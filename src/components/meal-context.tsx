import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Hash, MapPin, MessageCircle, Users } from "lucide-react";
import {
	HUNGER_LABELS,
	type Meal,
	MOOD_LABELS,
	normalizeTags,
	type ShareComment,
} from "#/lib/types";

export function hasMealContext(meal: Meal) {
	return Boolean(
		meal.hunger_before ||
			meal.fullness_after ||
			meal.mood ||
			meal.place ||
			meal.company ||
			normalizeTags(meal.tags).length,
	);
}

/** Resumen compacto del contexto de una comida (hambre, ánimo, lugar…). */
export function MealContextLine({ meal }: { meal: Meal }) {
	if (!hasMealContext(meal)) return null;
	const tags = normalizeTags(meal.tags);
	const hunger = [
		meal.hunger_before ? `Hambre ${meal.hunger_before}/5` : "",
		meal.fullness_after ? `Saciedad ${meal.fullness_after}/5` : "",
	]
		.filter(Boolean)
		.join(" → ");

	return (
		<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
			{hunger && <span>{hunger}</span>}
			{meal.mood && <span>{MOOD_LABELS[meal.mood]}</span>}
			{meal.place && (
				<span className="flex items-center gap-1">
					<MapPin className="size-3" />
					{meal.place}
				</span>
			)}
			{meal.company && (
				<span className="flex items-center gap-1">
					<Users className="size-3" />
					{meal.company}
				</span>
			)}
			{tags.map((tag) => (
				<span
					key={tag}
					className="flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-primary"
				>
					<Hash className="size-3" />
					{tag}
				</span>
			))}
		</div>
	);
}

/** Detalle completo para el diálogo de vista previa. */
export function MealContextDetails({ meal }: { meal: Meal }) {
	if (!hasMealContext(meal)) return null;
	const rows: [string, string][] = [];
	if (meal.hunger_before)
		rows.push([
			"Hambre antes",
			`${meal.hunger_before}/5 · ${HUNGER_LABELS[meal.hunger_before]}`,
		]);
	if (meal.fullness_after)
		rows.push([
			"Saciedad después",
			`${meal.fullness_after}/5 · ${HUNGER_LABELS[meal.fullness_after]}`,
		]);
	if (meal.mood) rows.push(["Ánimo", MOOD_LABELS[meal.mood]]);
	if (meal.place) rows.push(["Lugar", meal.place]);
	if (meal.company) rows.push(["Compañía", meal.company]);
	const tags = normalizeTags(meal.tags);

	return (
		<div className="grid gap-2 rounded-xl bg-muted/50 p-3 text-sm">
			{rows.length > 0 && (
				<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
					{rows.map(([label, value]) => (
						<div key={label} className="contents">
							<dt className="text-muted-foreground">{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
			)}
			{tags.length > 0 && (
				<div className="flex flex-wrap gap-1.5">
					{tags.map((tag) => (
						<span
							key={tag}
							className="flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-primary text-xs"
						>
							<Hash className="size-3" />
							{tag}
						</span>
					))}
				</div>
			)}
		</div>
	);
}

export function CommentBubbles({
	comments,
	className = "",
}: {
	comments: Pick<
		ShareComment,
		"id" | "author_name" | "body" | "created" | "read"
	>[];
	className?: string;
}) {
	if (comments.length === 0) return null;
	return (
		<ul className={`grid gap-2 ${className}`}>
			{comments.map((comment) => (
				<li
					key={comment.id}
					className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm"
				>
					<p className="mb-1 flex items-center gap-1.5 font-medium text-primary text-xs">
						<MessageCircle className="size-3.5" />
						{comment.author_name || "Nutricionista"}
						<span className="font-normal text-muted-foreground">
							·{" "}
							{format(new Date(comment.created), "d MMM, HH:mm", {
								locale: es,
							})}
						</span>
						{!comment.read && (
							<span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 font-semibold text-[10px] text-primary-foreground">
								Nuevo
							</span>
						)}
					</p>
					<p className="whitespace-pre-wrap break-words">{comment.body}</p>
				</li>
			))}
		</ul>
	);
}
