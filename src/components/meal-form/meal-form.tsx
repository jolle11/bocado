import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Textarea } from "#/components/ui/textarea";
import { useT } from "#/lib/i18n";
import { isOffline } from "#/lib/offline-queue";
import { pb } from "#/lib/pocketbase";
import { useCreateMealTemplate, useTrackTemplateUse } from "#/lib/queries";
import { toast } from "#/lib/toast";
import {
	type MealForm as MealFormValues,
	type MealPhoto,
	type MealTemplate,
	mealFormSchema,
	normalizeEntryType,
	normalizeTags,
	templateNameFrom,
} from "#/lib/types";
import { useUploadThing } from "#/lib/uploadthing";
import { deleteUploadthingFiles } from "#/lib/uploadthing-files";
import {
	ContextSection,
	MoodPicker,
	ScalePicker,
	TagsInput,
	TextDetail,
} from "./context-fields";
import {
	EntryTypePicker,
	FieldError,
	MealTypePicker,
	Switch,
	WaterAmountField,
} from "./fields";
import { PhotoPicker, usePhotoDrafts } from "./photo-picker";
import { TemplatePicker } from "./template-picker";

export function MealForm({
	initialValues,
	isEdit = false,
	onSubmit,
	showTemplates = false,
}: {
	initialValues: MealFormValues;
	/** Editing an existing entry: the button says "Save changes". */
	isEdit?: boolean;
	onSubmit: (values: MealFormValues) => Promise<void>;
	/** Muestra los favoritos para rellenar el formulario (solo al crear). */
	showTemplates?: boolean;
}) {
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
	const [entryType, setEntryType] = useState(initialValues.entry_type);
	const [finished, setFinished] = useState(initialValues.finished);
	const [saveAsTemplate, setSaveAsTemplate] = useState(false);
	const [templateName, setTemplateName] = useState("");

	const form = useForm({
		defaultValues: initialValues,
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
					uploadedKeys = uploaded.map((photo) => photo.key);
				}
				const savedPhotos =
					value.entry_type === "meal"
						? [...photos.existingPhotos, ...uploaded]
						: [];
				// Water entries are labelled by the app, in the reader's language.
				const description =
					value.entry_type === "water" ? "" : value.description.trim();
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

				const keptKeys = new Set(savedPhotos.map((photo) => photo.key));
				const removedKeys = initialValues.photos
					.map((photo) => photo.key)
					.filter((key) => key && !keptKeys.has(key));
				await deleteUploadthingFiles(removedKeys).catch((cleanupError) => {
					console.error("Could not delete removed photos", cleanupError);
				});
			} catch {
				await deleteUploadthingFiles(uploadedKeys).catch((cleanupError) => {
					console.error("Could not clean up failed uploads", cleanupError);
				});
				setError(t.form.saveError);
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

	return (
		<form
			className="flex flex-col gap-6"
			onSubmit={(event) => {
				event.preventDefault();
				form.handleSubmit();
			}}
		>
			{showTemplates && <TemplatePicker onPick={applyTemplate} />}

			<form.Field name="entry_type">
				{(field) => (
					<EntryTypePicker
						value={field.state.value}
						onChange={(type) => {
							field.handleChange(type);
							setEntryType(type);
						}}
					/>
				)}
			</form.Field>

			{entryType === "meal" && (
				<PhotoPicker drafts={photos} disabled={busy} onError={setError} />
			)}

			{entryType === "meal" && (
				<form.Field name="meal_type">
					{(field) => (
						<MealTypePicker
							value={field.state.value}
							onChange={field.handleChange}
						/>
					)}
				</form.Field>
			)}

			{entryType === "water" ? (
				<form.Field name="water_ml">
					{(field) => (
						<WaterAmountField
							value={field.state.value}
							onChange={field.handleChange}
							error={field.state.meta.errors[0]?.message}
						/>
					)}
				</form.Field>
			) : (
				<form.Field name="description">
					{(field) => (
						<div className="grid gap-2">
							<Label htmlFor="description">
								{entryType === "meal"
									? t.form.whatDidYouEat
									: t.form.whatToNote}
							</Label>
							<Textarea
								id="description"
								rows={4}
								value={field.state.value}
								onChange={(event) => field.handleChange(event.target.value)}
								placeholder={
									entryType === "meal"
										? t.form.mealPlaceholder
										: t.form.extraPlaceholder
								}
							/>
							<FieldError message={field.state.meta.errors[0]?.message} />
						</div>
					)}
				</form.Field>
			)}

			{entryType === "meal" && (
				<div className="grid gap-3 rounded-xl border bg-card p-4">
					<form.Field name="finished">
						{(field) => (
							<div className="flex items-center justify-between gap-4">
								<div>
									<Label htmlFor="finished">{t.form.finished}</Label>
									<p className="mt-0.5 text-muted-foreground text-xs">
										{t.form.finishedHint}
									</p>
								</div>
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
							</div>
						)}
					</form.Field>

					{!finished && (
						<form.Field name="unfinished_note">
							{(field) => (
								<div className="grid gap-2 border-border border-t pt-3">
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
										onChange={(event) => field.handleChange(event.target.value)}
										placeholder={t.form.unfinishedPlaceholder}
									/>
									<FieldError message={field.state.meta.errors[0]?.message} />
								</div>
							)}
						</form.Field>
					)}
				</div>
			)}

			{entryType !== "water" && (
				<ContextSection
					defaultOpen={Boolean(
						initialValues.hunger_before ||
							initialValues.fullness_after ||
							initialValues.mood ||
							initialValues.place ||
							initialValues.company ||
							normalizeTags(initialValues.tags).length,
					)}
				>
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
					<form.Field name="tags">
						{(field) => (
							<TagsInput
								value={field.state.value}
								onChange={field.handleChange}
							/>
						)}
					</form.Field>
				</ContextSection>
			)}

			<form.Field name="eaten_at">
				{(field) => (
					<div className="grid gap-2">
						<Label htmlFor="eaten_at">{t.form.when}</Label>
						<input
							id="eaten_at"
							type="datetime-local"
							className="h-10 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
							value={field.state.value}
							onChange={(event) => field.handleChange(event.target.value)}
						/>
					</div>
				)}
			</form.Field>

			<div className="grid gap-3 rounded-xl border bg-card p-4">
				<div className="flex items-center justify-between gap-4">
					<div>
						<Label htmlFor="save-template">{t.form.saveAsFavorite}</Label>
						<p className="mt-0.5 text-muted-foreground text-xs">
							{t.form.saveAsFavoriteHint}
						</p>
					</div>
					<Switch
						id="save-template"
						checked={saveAsTemplate}
						onLabel={t.form.willSaveFavorite}
						offLabel={t.form.wontSaveFavorite}
						onChange={setSaveAsTemplate}
					/>
				</div>
				{saveAsTemplate && (
					<div className="grid gap-2 border-border border-t pt-3">
						<Label htmlFor="template-name">
							{t.form.name}{" "}
							<span className="font-normal text-muted-foreground">
								{t.common.optional}
							</span>
						</Label>
						<form.Subscribe
							selector={(state) =>
								state.values.entry_type === "water"
									? t.entryTypes.water
									: templateNameFrom(
											state.values.description,
											t.form.favoriteNamePlaceholder,
										)
							}
						>
							{(defaultName) => (
								<Input
									id="template-name"
									maxLength={80}
									value={templateName}
									onChange={(event) => setTemplateName(event.target.value)}
									placeholder={defaultName}
								/>
							)}
						</form.Subscribe>
					</div>
				)}
			</div>

			{error && <p className="text-destructive text-sm">{error}</p>}

			<Button type="submit" size="lg" disabled={busy}>
				{busy
					? t.form.saving
					: isEdit
						? t.form.saveChanges
						: t.form.saveEntry[entryType]}
			</Button>
		</form>
	);
}
