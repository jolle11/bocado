import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { CircleAlert, Pencil, Repeat2, Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { CommentBubbles, MealContextDetails } from "#/components/meal-context";
import { formatWater } from "#/components/meal-form/fields";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { useComposer } from "#/lib/composer";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	type Meal,
	mealPhotos,
	normalizeEntryType,
	type ShareComment,
} from "#/lib/types";

export function MealPreviewDialog({
	meal,
	open,
	onOpenChange,
	comments = [],
	onDelete,
}: {
	meal: Meal;
	comments?: ShareComment[];
	/** Sin esto es de solo lectura (vista pública). */
	onDelete?: (id: string) => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const composer = useComposer();
	const t = useT();
	const locale = useDateLocale();
	const entryType = normalizeEntryType(meal.entry_type);
	const photos = mealPhotos(meal);

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
				<Dialog.Content
					className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden bg-popover rounded-[1.75rem] border text-card-foreground shadow-2xl outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
					aria-describedby={undefined}
				>
					<div className="flex items-center justify-between border-b px-4 py-3">
						<div>
							<Dialog.Title className="font-semibold">
								{entryType === "meal"
									? (t.mealTypes[meal.meal_type] ?? meal.meal_type)
									: t.entryTypes[entryType]}{" "}
								· {format(new Date(meal.eaten_at), "HH:mm")}
							</Dialog.Title>
							<p className="text-muted-foreground text-xs first-letter:uppercase">
								{format(new Date(meal.eaten_at), t.dates.dayLong, {
									locale,
								})}
							</p>
						</div>
						<Dialog.Close asChild>
							<Button variant="ghost" size="icon" aria-label={t.common.close}>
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
										className="aspect-square max-h-[60dvh] w-full object-contain"
										loading="lazy"
										decoding="async"
									/>
								))}
							</div>
						)}

						<div className="space-y-4 p-5">
							{meal.unfinished && (
								<Badge
									variant="outline"
									className="border-amber-300 text-amber-700 dark:text-amber-400"
								>
									<CircleAlert className="size-3.5" />
									{t.common.notFinished}
								</Badge>
							)}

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

					{onDelete && (
						<div className="flex gap-2 border-t p-4">
							<Button
								variant="ghost"
								size="icon"
								className="mr-auto text-destructive hover:text-destructive"
								aria-label={t.meal.deleteEntry}
								title={t.common.delete}
								onClick={() => {
									onOpenChange(false);
									onDelete(meal.id);
								}}
							>
								<Trash2 className="size-4" />
							</Button>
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
						</div>
					)}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
