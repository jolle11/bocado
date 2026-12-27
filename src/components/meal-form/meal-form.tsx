import { useForm, useStore } from "@tanstack/react-form";
import { format, isToday } from "date-fns";
import {
	ChevronDown,
	Clock,
	Hash,
	MapPin,
	PieChart,
	Smile,
	Star,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Textarea } from "#/components/ui/textarea";
import { useDateLocale, useLanguage, useT } from "#/lib/i18n";
import { isOffline } from "#/lib/offline-queue";
import { pb } from "#/lib/pocketbase";
import {
	MealConflictError,
	useCreateMealTemplate,
	useTrackTemplateUse,
} from "#/lib/queries";
import { toast } from "#/lib/toast";
import {
	ENTRY_TYPES,
	type EntryType,
	MEAL_TYPES,
	type MealForm as MealFormValues,
	type MealPhoto,
	type MealTemplate,
	mealFormSchema,
	normalizeEntryType,
	normalizeTags,
	photoKeys,
	templateNameFrom,
} from "#/lib/types";
import { useUploadThing } from "#/lib/uploadthing";
import { deleteUploadthingFiles } from "#/lib/uploadthing-files";
import {
	MoodPicker,
	ScalePicker,
	TagsInput,
	TextDetail,
} from "./context-fields";
import {
	ENTRY_TYPE_ICONS,
	FieldError,
	Switch,
	WaterAmountField,
} from "./fields";
import { PhotoStrip, usePhotoDrafts } from "./photo-picker";
import { TemplatePicker } from "./template-picker";
import {
	type DraftOptions,
	useDraftAutosave,
	useStartValues,
} from "./use-draft";

interface MealFormProps {
	initialValues: MealFormValues;
	/** Editing an existing entry: the button says "Save changes". */
	isEdit?: boolean;
	onSubmit: (values: MealFormValues) => Promise<void>;
	/** Muestra los favoritos para rellenar el formulario (solo al crear). */
	showTemplates?: boolean;
	/** id del <form>, para poder enviarlo desde un botón externo. */
	formId?: string;
	/** En móvil el envío lo hace un botón externo (p. ej. el + de la barra). */
	externalSubmitOnMobile?: boolean;
	/** Guarda en el dispositivo lo que se va escribiendo. */
	draft?: DraftOptions;
	/** Avisa de si hay fotos nuevas, que se pierden al cerrar. */
	onUnsavedPhotos?: (unsaved: boolean) => void;
}

export function MealForm(props: MealFormProps) {
	// "Empezar de cero" monta el formulario de nuevo.
	const [round, setRound] = useState(0);
	return (
		<MealFormBody
			key={round}
			{...props}
			onStartOver={() => setRound((current) => current + 1)}
		/>
	);
}

function MealFormBody({
	initialValues: givenValues,
	isEdit = false,
	onSubmit,
	showTemplates = false,
	formId,
	externalSubmitOnMobile = false,
	draft,
	onUnsavedPhotos,
	onStartOver,
}: MealFormProps & { onStartOver: () => void }) {
	const {
		initial: initialValues,
		values: startValues,
		restored,
	} = useStartValues(givenValues, draft);
	const { startUpload, isUploading } = useUploadThing("mealImage", {
		headers: () => ({
			Authorization: `Bearer ${pb.authStore.token}`,
		}),
	});
	const photos = usePhotoDrafts(initialValues.photos);
	const t = useT();
	const createTemplate = useCreateMealTemplate();
	const trackTemplateUse = useTrackTemplateUse();
	const [usedTemplateId, setUsedTemplateId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const [entryType, setEntryType] = useState(startValues.entry_type);
	const [finished, setFinished] = useState(startValues.finished);
	const [saveAsTemplate, setSaveAsTemplate] = useState(false);
	const [templateName, setTemplateName] = useState("");
	const [panel, setPanel] = useState<Panel | null>(null);
	const [timeOpen, setTimeOpen] = useState(false);

	const form = useForm({
		defaultValues: startValues,
		validators: { onSubmit: mealFormSchema },
		onSubmit: async ({ value }) => {
			setError(null);
			if (
				isOffline() &&
				value.entry_type === "meal" &&
				(photos.files.length > 0 || photos.existingPhotos.length > 0)
			) {
				setError(t.form.offlinePhotos);
				return;
			}
			setIsSaving(true);
			let uploadedKeys: string[] = [];
			try {
				let uploaded: MealPhoto[] = [];
				if (value.entry_type === "meal" && photos.files.length > 0) {
					const result = await startUpload(photos.files);
					if (!result || result.length !== photos.files.length) {
						throw new Error("upload failed");
					}
					uploaded = result.map((file) => file.serverData);
					uploadedKeys = photoKeys({ photos: uploaded });
				}
				const savedPhotos =
					value.entry_type === "meal"
						? [...photos.existingPhotos, ...uploaded]
						: [];
				// Water entries are labelled by the app, in the reader's language.
				const description =
					value.entry_type === "water" ? "" : value.description.trim();
				drafts.settle();
				await onSubmit({
					...value,
					description,
					photos: savedPhotos,
					photo_url: savedPhotos[0]?.url ?? "",
					photo_key: savedPhotos[0]?.key ?? "",
				});
				uploadedKeys = [];

				if (saveAsTemplate && !isOffline()) {
					await createTemplate
						.mutateAsync({
							name:
								templateName.trim() ||
								templateNameFrom(description, t.form.defaultFavoriteName),
							entry_type: value.entry_type,
							meal_type: value.entry_type === "meal" ? value.meal_type : "",
							description: value.entry_type === "water" ? "" : description,
							water_ml: value.entry_type === "water" ? value.water_ml : 0,
						})
						.catch((templateError) => {
							console.error("Could not save template", templateError);
							toast.error(t.form.favoriteError);
						});
				}
				if (usedTemplateId) {
					trackTemplateUse.mutate(usedTemplateId);
				}

				const keptKeys = new Set(photoKeys({ photos: savedPhotos }));
				const removedKeys = photoKeys(initialValues).filter(
					(key) => !keptKeys.has(key),
				);
				await deleteUploadthingFiles(removedKeys).catch((cleanupError) => {
					console.error("Could not delete removed photos", cleanupError);
				});
			} catch (submitError) {
				drafts.resume();
				await deleteUploadthingFiles(uploadedKeys).catch((cleanupError) => {
					console.error("Could not clean up failed uploads", cleanupError);
				});
				setError(
					submitError instanceof MealConflictError
						? t.meal.conflict
						: t.form.saveError,
				);
			} finally {
				setIsSaving(false);
			}
		},
	});

	function applyTemplate(template: MealTemplate) {
		const type = normalizeEntryType(template.entry_type);
		setUsedTemplateId(template.id);
		form.setFieldValue("entry_type", type);
		setEntryType(type);
		if (template.meal_type) form.setFieldValue("meal_type", template.meal_type);
		if (type === "water") {
			form.setFieldValue("water_ml", template.water_ml || 250);
		} else {
			form.setFieldValue("description", template.description);
		}
	}

	const busy = photos.isOptimizing || isUploading || isSaving;
	const values = useStore(form.store, (state) => state.values);
	const drafts = useDraftAutosave(values, initialValues, draft);
	const unsavedPhotos = photos.files.length > 0;
	useEffect(() => {
		onUnsavedPhotos?.(unsavedPhotos);
		return () => onUnsavedPhotos?.(false);
	}, [unsavedPhotos, onUnsavedPhotos]);
	const togglePanel = (next: Panel) =>
		setPanel((current) => (current === next ? null : next));

	const tools: {
		id: Panel;
		icon: typeof Smile;
		label: string;
		active: boolean;
	}[] = [];
	if (entryType !== "water") {
		tools.push({
			id: "feel",
			icon: Smile,
			label: t.form.howDidYouFeel,
			active: Boolean(
				values.mood || values.hunger_before || values.fullness_after,
			),
		});
		tools.push({
			id: "where",
			icon: MapPin,
			label: `${t.form.where} · ${t.form.withWhom}`,
			active: Boolean(values.place || values.company),
		});
		tools.push({
			id: "tags",
			icon: Hash,
			label: t.form.tags,
			active: normalizeTags(values.tags).length > 0,
		});
	}
	if (entryType === "meal") {
		tools.push({
			id: "finished",
			icon: PieChart,
			label: t.form.finished,
			active: !finished,
		});
	}
	tools.push({
		id: "favorite",
		icon: Star,
		label: t.form.saveAsFavorite,
		active: saveAsTemplate,
	});

	return (
		<form
			id={formId}
			className="flex flex-col gap-4 pb-24 md:min-h-[calc(100dvh-12rem)] md:pb-0 in-[.composer-sheet]:min-h-0 in-[.composer-sheet]:flex-1 in-[.composer-sheet]:pb-0"
			onSubmit={(event) => {
				event.preventDefault();
				if (busy) return;
				form.handleSubmit();
			}}
		>
			{restored && (
				<p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-secondary px-4 py-2.5 text-secondary-foreground text-sm">
					<span className="flex-1">{t.form.draftRestored}</span>
					<button
						type="button"
						className="font-bold underline underline-offset-4"
						onClick={() => {
							drafts.settle();
							onStartOver();
						}}
					>
						{t.form.draftDiscard}
					</button>
				</p>
			)}

			<form.Field name="entry_type">
				{(field) => (
					<EntryTypeTabs
						value={field.state.value}
						onChange={(type) => {
							field.handleChange(type);
							setEntryType(type);
							setPanel(null);
						}}
					/>
				)}
			</form.Field>

			<div className="flex flex-wrap items-center gap-2">
				{entryType === "meal" && (
					<form.Field name="meal_type">
						{(field) => (
							<label className="bg-card relative flex items-center gap-1 rounded-full border py-1.5 pr-3 pl-3.5 font-medium text-sm">
								<span className="sr-only">{t.form.type}</span>
								<select
									value={field.state.value}
									onChange={(event) =>
										field.handleChange(
											event.target.value as typeof field.state.value,
										)
									}
									className="appearance-none bg-transparent pr-4 outline-none"
								>
									{MEAL_TYPES.map((type) => (
										<option key={type} value={type}>
											{t.mealTypes[type]}
										</option>
									))}
								</select>
								<ChevronDown className="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground" />
							</label>
						)}
					</form.Field>
				)}
				<form.Field name="eaten_at">
					{(field) => (
						<>
							<WhenChip
								value={field.state.value}
								open={timeOpen}
								onToggle={() => setTimeOpen(!timeOpen)}
							/>
							<FieldError message={field.state.meta.errors[0]?.message} />
						</>
					)}
				</form.Field>
			</div>

			{timeOpen && (
				<form.Field name="eaten_at">
					{(field) => (
						<WhenPanel
							value={field.state.value}
							onChange={field.handleChange}
						/>
					)}
				</form.Field>
			)}

			{entryType === "water" ? (
				<form.Field name="water_ml">
					{(field) => (
						<div className="grid gap-3">
							<WaterAmountField
								value={field.state.value}
								onChange={field.handleChange}
								error={field.state.meta.errors[0]?.message}
							/>
							<div className="flex justify-center gap-2">
								{[250, 500, 750].map((ml) => (
									<button
										key={ml}
										type="button"
										aria-pressed={field.state.value === ml}
										onClick={() => field.handleChange(ml)}
										className={`rounded-full border px-4 py-1.5 text-sm ${
											field.state.value === ml
												? "border-primary bg-primary text-primary-foreground"
												: "text-muted-foreground hover:bg-accent"
										}`}
									>
										{ml} ml
									</button>
								))}
							</div>
						</div>
					)}
				</form.Field>
			) : (
				<form.Field name="description">
					{(field) => (
						<div className="grid gap-1">
							<Label htmlFor="description" className="sr-only">
								{entryType === "meal"
									? t.form.whatDidYouEat
									: t.form.whatToNote}
							</Label>
							<textarea
								id="description"
								rows={4}
								value={field.state.value}
								onChange={(event) => field.handleChange(event.target.value)}
								placeholder={
									entryType === "meal"
										? t.form.whatDidYouEat
										: t.form.whatToNote
								}
								className="bg-card min-h-32 w-full resize-none rounded-3xl border border-input px-5 py-4 font-medium text-xl leading-relaxed outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
							/>
							<FieldError message={field.state.meta.errors[0]?.message} />
						</div>
					)}
				</form.Field>
			)}

			{entryType === "meal" && (
				<PhotoStrip drafts={photos} disabled={busy} onError={setError} />
			)}

			{showTemplates && <TemplatePicker onPick={applyTemplate} />}

			<div className="flex-1" />

			<div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-20 mx-auto grid max-w-2xl gap-2 md:sticky md:inset-x-auto md:bottom-4 md:-mx-1 md:w-auto md:max-w-none in-[.composer-sheet]:sticky in-[.composer-sheet]:inset-x-auto in-[.composer-sheet]:bottom-0 in-[.composer-sheet]:-mx-1 in-[.composer-sheet]:max-w-none in-[.composer-sheet]:pb-4">
				{panel && (
					<div className="bg-popover grid max-h-[50vh] gap-5 overflow-y-auto rounded-3xl border p-4">
						{panel === "feel" && (
							<>
								{entryType === "meal" && (
									<div className="grid gap-5 sm:grid-cols-2">
										<form.Field name="hunger_before">
											{(field) => (
												<ScalePicker
													label={t.context.hungerBefore}
													value={field.state.value}
													onChange={field.handleChange}
												/>
											)}
										</form.Field>
										<form.Field name="fullness_after">
											{(field) => (
												<ScalePicker
													label={t.context.fullnessAfter}
													value={field.state.value}
													onChange={field.handleChange}
												/>
											)}
										</form.Field>
									</div>
								)}
								<form.Field name="mood">
									{(field) => (
										<MoodPicker
											value={field.state.value}
											onChange={field.handleChange}
										/>
									)}
								</form.Field>
							</>
						)}
						{panel === "where" && (
							<div className="grid gap-4 sm:grid-cols-2">
								<form.Field name="place">
									{(field) => (
										<TextDetail
											id="place"
											label={t.form.where}
											placeholder={t.form.wherePlaceholder}
											value={field.state.value}
											onChange={field.handleChange}
										/>
									)}
								</form.Field>
								<form.Field name="company">
									{(field) => (
										<TextDetail
											id="company"
											label={t.form.withWhom}
											placeholder={t.form.withWhomPlaceholder}
											value={field.state.value}
											onChange={field.handleChange}
										/>
									)}
								</form.Field>
							</div>
						)}
						{panel === "tags" && (
							<form.Field name="tags">
								{(field) => (
									<TagsInput
										value={field.state.value}
										onChange={field.handleChange}
									/>
								)}
							</form.Field>
						)}
						{panel === "finished" && (
							<>
								<form.Field name="finished">
									{(field) => (
										<ToggleRow
											id="finished"
											label={t.form.finished}
											hint={t.form.finishedHint}
										>
											<Switch
												id="finished"
												checked={field.state.value}
												onLabel={t.form.finishedOn}
												offLabel={t.common.notFinished}
												onChange={(next) => {
													field.handleChange(next);
													setFinished(next);
												}}
											/>
										</ToggleRow>
									)}
								</form.Field>
								{!finished && (
									<form.Field name="unfinished_note">
										{(field) => (
											<div className="grid gap-2">
												<Label htmlFor="unfinished_note">
													{t.form.whyUnfinished}{" "}
													<span className="font-normal text-muted-foreground">
														{t.common.optional}
													</span>
												</Label>
												<Textarea
													id="unfinished_note"
													rows={2}
													value={field.state.value}
													onChange={(event) =>
														field.handleChange(event.target.value)
													}
													placeholder={t.form.unfinishedPlaceholder}
												/>
												<FieldError
													message={field.state.meta.errors[0]?.message}
												/>
											</div>
										)}
									</form.Field>
								)}
							</>
						)}
						{panel === "favorite" && (
							<>
								<ToggleRow
									id="save-template"
									label={t.form.saveAsFavorite}
									hint={t.form.saveAsFavoriteHint}
								>
									<Switch
										id="save-template"
										checked={saveAsTemplate}
										onLabel={t.form.willSaveFavorite}
										offLabel={t.form.wontSaveFavorite}
										onChange={setSaveAsTemplate}
									/>
								</ToggleRow>
								{saveAsTemplate && (
									<div className="grid gap-2">
										<Label htmlFor="template-name">
											{t.form.name}{" "}
											<span className="font-normal text-muted-foreground">
												{t.common.optional}
											</span>
										</Label>
										<Input
											id="template-name"
											maxLength={80}
											value={templateName}
											onChange={(event) => setTemplateName(event.target.value)}
											placeholder={
												values.entry_type === "water"
													? t.entryTypes.water
													: templateNameFrom(
															values.description,
															t.form.favoriteNamePlaceholder,
														)
											}
										/>
									</div>
								)}
							</>
						)}
					</div>
				)}

				{error && (
					<p className="bg-card rounded-2xl border px-4 py-2 text-destructive text-sm">
						{error}
					</p>
				)}

				<div className="bg-popover flex items-center gap-1 rounded-full border p-1.5">
					<div
						className={`flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto ${externalSubmitOnMobile ? "max-md:justify-around" : ""}`}
					>
						{tools.map(({ id, icon: Icon, label, active }) => (
							<button
								key={id}
								type="button"
								title={label}
								aria-label={label}
								aria-expanded={panel === id}
								onClick={() => togglePanel(id)}
								className={`relative flex size-10 shrink-0 items-center justify-center rounded-full transition-colors ${
									panel === id
										? "bg-primary/15 text-primary"
										: active
											? "text-primary"
											: "text-muted-foreground hover:bg-accent"
								}`}
							>
								<Icon
									className="size-5"
									fill={id === "favorite" && active ? "currentColor" : "none"}
								/>
								{active && id !== "favorite" && (
									<span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary" />
								)}
							</button>
						))}
					</div>
					<Button
						type="submit"
						variant="brand"
						disabled={busy}
						className={`h-10 shrink-0 rounded-full px-5 ${externalSubmitOnMobile ? "max-md:hidden" : ""}`}
					>
						{busy
							? t.form.saving
							: isEdit
								? t.form.saveChanges
								: t.form.saveEntry[entryType]}
					</Button>
				</div>
			</div>
		</form>
	);
}

type Panel = "feel" | "where" | "tags" | "finished" | "favorite";

function EntryTypeTabs({
	value,
	onChange,
}: {
	value: EntryType;
	onChange: (type: EntryType) => void;
}) {
	const t = useT();
	return (
		<fieldset className="bg-card grid grid-cols-3 rounded-full border p-1">
			<legend className="sr-only">{t.form.whatToAdd}</legend>
			{ENTRY_TYPES.map((type) => {
				const Icon = ENTRY_TYPE_ICONS[type];
				return (
					<button
						key={type}
						type="button"
						aria-pressed={value === type}
						onClick={() => onChange(type)}
						className={`flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm transition-colors ${
							value === type
								? "bg-primary font-bold text-primary-foreground"
								: "text-muted-foreground"
						}`}
					>
						<Icon className="size-4" />
						{t.entryTypes[type]}
					</button>
				);
			})}
		</fieldset>
	);
}

function WhenChip({
	value,
	open,
	onToggle,
}: {
	value: string;
	open: boolean;
	onToggle: () => void;
}) {
	const t = useT();
	const locale = useDateLocale();
	const date = new Date(value);
	const valid = !Number.isNaN(date.getTime());
	const label = !valid
		? t.form.when
		: isToday(date)
			? `${t.nav.today}, ${format(date, "HH:mm")}`
			: format(date, "EEE d MMM, HH:mm", { locale });
	return (
		<button
			type="button"
			aria-expanded={open}
			aria-label={`${t.form.when}: ${label}`}
			onClick={onToggle}
			className={`bg-card flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm ${
				open ? "text-primary" : ""
			}`}
		>
			<Clock className="size-3.5 text-muted-foreground" />
			{label}
			<ChevronDown
				className={`size-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
			/>
		</button>
	);
}

function WhenPanel({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	const t = useT();
	const language = useLanguage();
	const rtf = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
	const quick: { label: string; minutes: number }[] = [
		{ label: rtf.format(0, "second"), minutes: 0 },
		{ label: rtf.format(-30, "minute"), minutes: 30 },
		{ label: rtf.format(-1, "hour"), minutes: 60 },
		{ label: rtf.format(-2, "hour"), minutes: 120 },
	];
	const toLocal = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm");
	return (
		<div className="bg-card grid gap-3 rounded-3xl border p-4">
			<div className="flex flex-wrap gap-2">
				{quick.map(({ label, minutes }) => (
					<button
						key={minutes}
						type="button"
						onClick={() =>
							onChange(toLocal(new Date(Date.now() - minutes * 60_000)))
						}
						className="rounded-full border px-3 py-1.5 text-sm first-letter:uppercase hover:bg-accent"
					>
						{label}
					</button>
				))}
			</div>
			<label className="sr-only" htmlFor="eaten_at">
				{t.form.when}
			</label>
			<input
				id="eaten_at"
				type="datetime-local"
				className="h-10 rounded-xl border border-input bg-transparent px-3 py-1 text-sm"
				value={value}
				onChange={(event) => onChange(event.target.value)}
			/>
		</div>
	);
}

function ToggleRow({
	id,
	label,
	hint,
	children,
}: {
	id: string;
	label: string;
	hint: string;
	children: ReactNode;
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<div>
				<Label htmlFor={id}>{label}</Label>
				<p className="mt-0.5 text-muted-foreground text-xs">{hint}</p>
			</div>
			{children}
		</div>
	);
}
