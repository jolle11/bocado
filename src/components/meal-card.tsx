import { format } from "date-fns";
import {
	ChevronRight,
	CircleAlert,
	Droplets,
	Images,
	MessageCircle,
	Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Plate } from "#/components/brand";
import { MealContextLine } from "#/components/meal-context";
import { formatWater } from "#/components/meal-form/fields";
import { MealPhotoThumb } from "#/components/meal-photo";
import { MealPreviewDialog } from "#/components/meal-preview-dialog";
import { Card, CardContent } from "#/components/ui/card";
import { useT } from "#/lib/i18n";
import { useImagePreference } from "#/lib/preferences";
import { useShareComments } from "#/lib/queries";
import {
	type Meal,
	mealPhotos,
	normalizeEntryType,
	type ShareComment,
} from "#/lib/types";

export function MealCard({
	meal,
	onDelete,
	comments: givenComments,
}: {
	meal: Meal;
	/** Sin esto la tarjeta es de solo lectura. */
	onDelete?: (id: string) => void;
	/** Comentarios del nutricionista; si no se pasan, en la app se cargan solos. */
	comments?: ShareComment[];
}) {
	const { data: allComments } = useShareComments(
		!givenComments && Boolean(onDelete),
	);
	const comments =
		givenComments ??
		(allComments ?? []).filter((comment) => comment.meal === meal.id);
	const unread = comments.filter((comment) => !comment.read).length;
	const [previewOpen, setPreviewOpen] = useState(false);
	const { showImages } = useImagePreference();
	const photos = mealPhotos(meal);
	const entryType = normalizeEntryType(meal.entry_type);
	const t = useT();

	if (entryType !== "meal") {
		return (
			<>
				<Card className="relative gap-0 py-0 cursor-pointer transition-colors hover:bg-accent/40">
					<CardContent className="flex items-center gap-3 p-4">
						<div
							className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
								entryType === "water"
									? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
									: "bg-orange-500/12 text-orange-700 dark:text-orange-300"
							}`}
						>
							{entryType === "water" ? (
								<Droplets className="size-5" />
							) : (
								<Sparkles className="size-5" />
							)}
						</div>
						<div className="min-w-0 flex-1">
							<p className="font-bold text-base leading-snug">
								{entryType === "water"
									? t.water.ofWater(formatWater(meal.water_ml ?? 0))
									: meal.description}
							</p>
							<p className="text-muted-foreground text-xs">
								{t.entryTypes[entryType]} ·{" "}
								{format(new Date(meal.eaten_at), "HH:mm")}
								<CommentCount total={comments.length} unread={unread} />
							</p>
							{entryType === "extra" && <MealContextLine meal={meal} />}
						</div>
						<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
					</CardContent>
					<PreviewTrigger
						label={t.meal.view(
							entryType === "water" ? t.water.record : meal.description,
						)}
						onClick={() => setPreviewOpen(true)}
					/>
				</Card>
				<MealPreviewDialog
					meal={meal}
					open={previewOpen}
					onOpenChange={setPreviewOpen}
					comments={comments}
					onDelete={onDelete}
				/>
			</>
		);
	}

	return (
		<>
			<Card className="relative cursor-pointer gap-0 overflow-hidden py-0 transition-colors hover:bg-accent/40">
				{showImages && photos.length > 0 && (
					<div
						className={`relative m-2 mb-0 overflow-hidden rounded-[1.1rem] ${
							photos.length === 1 ? "" : "grid grid-cols-2 gap-1"
						}`}
					>
						{photos.map((photo, index) => (
							<div
								key={photo.key || photo.url}
								className={
									photos.length === 3 && index === 0 ? "col-span-2" : ""
								}
							>
								<MealPhotoThumb
									photo={photo}
									alt={t.meal.photoAlt(meal.description, index + 1)}
									className="aspect-video h-full w-full object-cover"
									width={640}
									height={360}
								/>
							</div>
						))}
						{meal.unfinished && (
							<span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 font-bold text-card-foreground text-xs">
								<CircleAlert className="size-3.5" />
								{t.common.notFinished}
							</span>
						)}
					</div>
				)}
				<CardContent className="relative p-4">
					<div className="min-w-0">
						<div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 pr-6">
							<Plate bitten className="size-5 shrink-0 text-brand" />
							<span className="font-bold text-sm">
								{t.mealTypes[meal.meal_type] ?? meal.meal_type}
							</span>
							<span className="text-muted-foreground text-sm tabular-nums">
								{format(new Date(meal.eaten_at), "HH:mm")}
							</span>
							{!showImages && photos.length > 0 && (
								<span
									className="flex items-center gap-1 text-muted-foreground text-xs"
									title={t.meal.hiddenPhotos(photos.length)}
								>
									<Images className="size-3.5" />
									{photos.length}
								</span>
							)}
							{meal.unfinished && (!showImages || photos.length === 0) && (
								<span className="flex items-center gap-1 font-medium text-orange-700 text-xs dark:text-orange-300">
									<CircleAlert className="size-3.5" />
									{t.common.notFinished}
								</span>
							)}
							<CommentCount total={comments.length} unread={unread} />
						</div>
						<p className="mt-1.5 whitespace-pre-wrap font-medium text-base leading-snug">
							{meal.description}
						</p>
						<MealContextLine meal={meal} />
					</div>
					<ChevronRight className="absolute top-[1.125rem] right-4 size-4 text-muted-foreground" />
				</CardContent>
				<PreviewTrigger
					label={t.meal.view(meal.description)}
					onClick={() => setPreviewOpen(true)}
				/>
			</Card>
			<MealPreviewDialog
				meal={meal}
				open={previewOpen}
				onOpenChange={setPreviewOpen}
				comments={comments}
				onDelete={onDelete}
			/>
		</>
	);
}

function PreviewTrigger({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
			onClick={onClick}
		/>
	);
}

function CommentCount({ total, unread }: { total: number; unread: number }) {
	const t = useT();
	if (total === 0) return null;
	return (
		<span
			className={`ml-2 inline-flex items-center gap-1 text-xs ${
				unread ? "font-semibold text-primary" : "text-muted-foreground"
			}`}
			title={t.meal.commentCount(total)}
		>
			<MessageCircle className="size-3.5" />
			{total}
		</span>
	);
}
