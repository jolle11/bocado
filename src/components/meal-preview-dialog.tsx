import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
	CircleAlert,
	Droplets,
	Pencil,
	Repeat2,
	Sparkles,
	X,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { CommentBubbles, MealContextDetails } from "#/components/meal-context";
import { formatWater } from "#/components/meal-form/fields";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { useComposer } from "#/lib/composer";
import { useDateLocale, useT } from "#/lib/i18n";
import { type Meal, normalizeEntryType, type ShareComment } from "#/lib/types";

export function MealPreviewDialog({
	meal,
	open,
	onOpenChange,
	comments = [],
	readOnly = false,
}: {
	meal: Meal;
	comments?: ShareComment[];
	/** Vista pública: sin botón de editar. */
	readOnly?: boolean;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const composer = useComposer();
	const t = useT();
	const locale = useDateLocale();
	const entryType = normalizeEntryType(meal.entry_type);
	const photos = meal.photos?.length
		? meal.photos
		: meal.photo_url
			? [{ url: meal.photo_url, key: meal.photo_key }]
			: [];

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
				<Dialog.Content
					className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden glass-strong rounded-[1.75rem] border text-card-foreground shadow-2xl outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
					aria-describedby={undefined}
				>
					<div className="flex items-center justify-between border-b px-4 py-3">
						<div>
							<Dialog.Title className="font-semibold">
								{t.meal.preview}
							</Dialog.Title>
							<p className="text-muted-foreground text-xs capitalize">
								{format(new Date(meal.eaten_at), t.dates.previewDate, {
									locale,
								})}
							</p>
						</div>
						<Dialog.Close asChild>
							<Button
								variant="ghost"
								size="icon"
								aria-label={t.meal.closePreview}
							>
								<X className="size-5" />
							</Button>
						</Dialog.Close>
					</div>

					<div className="min-h-0 overflow-y-auto">
						{photos.length > 0 && (
							<div className="flex flex-col gap-1 bg-black">
								{photos.map((photo, index) => (
									<img
										key={photo.key || photo.url}
										src={photo.url}
										alt={t.meal.photoAlt(
											meal.description || t.entryTypes[entryType],
											index + 1,
										)}
										className="max-h-[60dvh] w-full object-contain"
										loading="lazy"
										decoding="async"
									/>
								))}
							</div>
						)}

						<div className="space-y-4 p-5">
							<div className="flex flex-wrap items-center gap-2">
								{entryType === "meal" ? (
									<Badge variant="secondary">
										{t.mealTypes[meal.meal_type] ?? meal.meal_type}
									</Badge>
								) : (
									<Badge variant="secondary">
										{entryType === "water" ? (
											<Droplets className="size-3.5" />
										) : (
											<Sparkles className="size-3.5" />
										)}
										{t.entryTypes[entryType]}
									</Badge>
								)}
								{meal.unfinished && (
									<Badge
										variant="outline"
										className="border-amber-300 text-amber-700 dark:text-amber-400"
									>
										<CircleAlert className="size-3.5" />
										{t.common.notFinished}
									</Badge>
								)}
							</div>

							<p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
								{entryType === "water"
									? t.water.ofWater(formatWater(meal.water_ml ?? 0))
									: meal.description}
							</p>

							{meal.unfinished_note && (
								<div className="rounded-xl bg-amber-500/10 p-3">
									<p className="mb-1 font-medium text-amber-800 text-xs dark:text-amber-300">
										{t.common.note}
									</p>
									<p className="whitespace-pre-wrap break-words text-sm">
										{meal.unfinished_note}
									</p>
								</div>
							)}

							<MealContextDetails meal={meal} />
							<CommentBubbles comments={comments} />
						</div>
					</div>

					<div className="flex justify-end gap-2 border-t p-4">
						<Dialog.Close asChild>
							<Button variant="outline">{t.common.close}</Button>
						</Dialog.Close>
						{!readOnly && (
							<Button
								variant="outline"
								onClick={() => {
									onOpenChange(false);
									composer.openNew({ repeat: meal.id });
								}}
							>
								<Repeat2 className="size-4" />
								{t.common.repeat}
							</Button>
						)}
						{!readOnly && (
							<Button asChild>
								<Link
									to="/edit/$mealId"
									params={{ mealId: meal.id }}
									onClick={(event) => {
										event.preventDefault();
										onOpenChange(false);
										composer.openEdit(meal.id);
									}}
								>
									<Pencil className="size-4" />
									{t.common.edit}
								</Link>
							</Button>
						)}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
