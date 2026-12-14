import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
	CircleAlert,
	Droplets,
	Images,
	MessageCircle,
	Pencil,
	Repeat2,
	Sparkles,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { MealContextLine } from "#/components/meal-context";
import { MealPreviewDialog } from "#/components/meal-preview-dialog";
import { Badge } from "#/components/ui/badge";
import { Card, CardContent } from "#/components/ui/card";
import { useComposer } from "#/lib/composer";
import { useImagePreference } from "#/lib/preferences";
import { useShareComments } from "#/lib/queries";
import {
	MEAL_TYPE_LABELS,
	type Meal,
	normalizeEntryType,
	type ShareComment,
} from "#/lib/types";

export function MealCard({
	meal,
	onDelete,
	comments: givenComments,
}: {
	meal: Meal;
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
	const photos = meal.photos?.length
		? meal.photos
		: meal.photo_url
			? [{ url: meal.photo_url, key: meal.photo_key }]
			: [];
	const entryType = normalizeEntryType(meal.entry_type);

	if (entryType !== "meal") {
		return (
			<>
				<Card className="relative gap-0 py-0 cursor-pointer transition-colors hover:bg-accent/40">
					<CardContent className="flex items-center gap-3 p-4">
						<div
							className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
								entryType === "water"
									? "bg-sky-500/10 text-sky-600"
									: "bg-amber-500/10 text-amber-600"
							}`}
						>
							{entryType === "water" ? (
								<Droplets className="size-5" />
							) : (
								<Sparkles className="size-5" />
							)}
						</div>
						<div className="min-w-0 flex-1">
							<p className="font-medium text-sm">
								{entryType === "water"
									? formatWater(meal.water_ml ?? 0)
									: meal.description}
							</p>
							<p className="text-muted-foreground text-xs">
								{entryType === "water" ? "Agua" : "Extra"} ·{" "}
								{format(new Date(meal.eaten_at), "HH:mm")}
								<CommentCount total={comments.length} unread={unread} />
							</p>
							{entryType === "extra" && <MealContextLine meal={meal} />}
						</div>
						{onDelete && <EntryActions mealId={meal.id} onDelete={onDelete} />}
					</CardContent>
					<PreviewTrigger
						label={`Ver ${entryType === "water" ? "registro de agua" : meal.description}`}
						onClick={() => setPreviewOpen(true)}
					/>
				</Card>
				<MealPreviewDialog
					meal={meal}
					open={previewOpen}
					onOpenChange={setPreviewOpen}
					comments={comments}
					readOnly={!onDelete}
				/>
			</>
		);
	}

	return (
		<>
			<Card className="relative cursor-pointer gap-3 overflow-hidden py-0 transition-colors hover:bg-accent/40">
				{showImages && photos.length > 0 && (
					<div
						className={
							photos.length === 1
								? "relative"
								: "relative grid grid-cols-2 gap-0.5 bg-border"
						}
					>
						{photos.map((photo, index) => (
							<div
								key={photo.key || photo.url}
								className={
									photos.length === 3 && index === 0 ? "col-span-2" : ""
								}
							>
								<img
									src={photo.url}
									alt={`${meal.description}, foto ${index + 1}`}
									className="aspect-video h-full w-full object-cover"
									width={640}
									height={360}
									loading="lazy"
									decoding="async"
								/>
							</div>
						))}
						{meal.unfinished && (
							<span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-amber-50/95 px-2.5 py-1 font-semibold text-amber-900 text-xs shadow-sm ring-1 ring-amber-700/15 backdrop-blur">
								<CircleAlert className="size-3.5" />
								No terminada
							</span>
						)}
					</div>
				)}
				<CardContent className="flex items-start gap-3 p-4">
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-2">
							<Badge variant="secondary">
								{MEAL_TYPE_LABELS[meal.meal_type] ?? meal.meal_type}
							</Badge>
							<span className="text-muted-foreground text-sm">
								{format(new Date(meal.eaten_at), "HH:mm")}
							</span>
							{!showImages && photos.length > 0 && (
								<span
									className="flex items-center gap-1 text-muted-foreground text-xs"
									title={`${photos.length} fotos ocultas`}
								>
									<Images className="size-3.5" />
									{photos.length}
								</span>
							)}
							{meal.unfinished && (!showImages || photos.length === 0) && (
								<span className="flex items-center gap-1 font-medium text-amber-700 text-xs dark:text-amber-400">
									<CircleAlert className="size-3.5" />
									No terminada
								</span>
							)}
							<CommentCount total={comments.length} unread={unread} />
						</div>
						<p className="mt-2 whitespace-pre-wrap text-sm">
							{meal.description}
						</p>
						<MealContextLine meal={meal} />
					</div>
					{onDelete && <EntryActions mealId={meal.id} onDelete={onDelete} />}
				</CardContent>
				<PreviewTrigger
					label={`Ver ${meal.description}`}
					onClick={() => setPreviewOpen(true)}
				/>
			</Card>
			<MealPreviewDialog
				meal={meal}
				open={previewOpen}
				onOpenChange={setPreviewOpen}
				comments={comments}
				readOnly={!onDelete}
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

function formatWater(ml: number) {
	if (ml >= 1000) {
		const liters = ml / 1000;
		return `${Number.isInteger(liters) ? liters : liters.toFixed(2)} l de agua`;
	}
	return `${ml} ml de agua`;
}

function EntryActions({
	mealId,
	onDelete,
}: {
	mealId: string;
	onDelete: (id: string) => void;
}) {
	const composer = useComposer();

	return (
		<div className="relative z-20 flex shrink-0 gap-1">
			<button
				type="button"
				onClick={() => composer.openNew({ repeat: mealId })}
				onClickCapture={(event) => event.stopPropagation()}
				onKeyDown={(event) => event.stopPropagation()}
				className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Repetir entrada"
				title="Repetir"
			>
				<Repeat2 className="size-4" />
			</button>
			<Link
				to="/edit/$mealId"
				params={{ mealId }}
				className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Editar entrada"
				title="Editar"
				onClick={(event) => {
					event.stopPropagation();
					event.preventDefault();
					composer.openEdit(mealId);
				}}
				onKeyDown={(event) => event.stopPropagation()}
			>
				<Pencil className="size-4" />
			</Link>
			<button
				type="button"
				onClick={() => onDelete(mealId)}
				onClickCapture={(event) => event.stopPropagation()}
				onKeyDown={(event) => event.stopPropagation()}
				className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-destructive"
				aria-label="Borrar entrada"
				title="Borrar"
			>
				<Trash2 className="size-4" />
			</button>
		</div>
	);
}

function CommentCount({ total, unread }: { total: number; unread: number }) {
	if (total === 0) return null;
	return (
		<span
			className={`ml-2 inline-flex items-center gap-1 text-xs ${
				unread ? "font-semibold text-primary" : "text-muted-foreground"
			}`}
			title={`${total} comentario${total === 1 ? "" : "s"} del nutricionista`}
		>
			<MessageCircle className="size-3.5" />
			{total}
		</span>
	);
}
