import { format } from "date-fns";
import { Hash, MapPin, MessageCircle, Users } from "lucide-react";
import { useDateLocale, useT } from "#/lib/i18n";
import { type Meal, normalizeTags, type ShareComment } from "#/lib/types";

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
	const t = useT();
	if (!hasMealContext(meal)) return null;
	const tags = normalizeTags(meal.tags);
	const hunger = [
		meal.hunger_before ? t.context.hunger(meal.hunger_before) : "",
		meal.fullness_after ? t.context.fullness(meal.fullness_after) : "",
	]
		.filter(Boolean)
		.join(" → ");

	return (
		<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
			{hunger && <span>{hunger}</span>}
			{meal.mood && <span>{t.moods[meal.mood]}</span>}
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
	const t = useT();
	if (!hasMealContext(meal)) return null;
	const rows: [string, string][] = [];
	if (meal.hunger_before)
		rows.push([
			t.context.hungerBefore,
			`${meal.hunger_before}/5 · ${t.hungerLevels[meal.hunger_before]}`,
		]);
	if (meal.fullness_after)
		rows.push([
			t.context.fullnessAfter,
			`${meal.fullness_after}/5 · ${t.hungerLevels[meal.fullness_after]}`,
		]);
	if (meal.mood) rows.push([t.context.mood, t.moods[meal.mood]]);
	if (meal.place) rows.push([t.context.place, meal.place]);
	if (meal.company) rows.push([t.context.company, meal.company]);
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
		"id" | "author_name" | "body" | "created" | "read" | "from_owner"
	>[];
	className?: string;
}) {
	const t = useT();
	const locale = useDateLocale();
	if (comments.length === 0) return null;
	return (
		<ul className={`grid gap-2 ${className}`}>
			{comments.map((comment) => (
				<li
					key={comment.id}
					className={`rounded-xl border p-3 text-sm ${
						comment.from_owner
							? "ml-6 bg-muted/50"
							: "border-primary/20 bg-primary/5"
					}`}
				>
					<p className="mb-1 flex items-center gap-1.5 font-medium text-primary text-xs">
						<MessageCircle className="size-3.5" />
						{comment.author_name || t.common.nutritionist}
						<span className="font-normal text-muted-foreground">
							·{" "}
							{format(new Date(comment.created), t.dates.dayMonthTime, {
								locale,
							})}
						</span>
						{!comment.read && (
							<span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 font-semibold text-[10px] text-primary-foreground">
								{t.common.new}
							</span>
						)}
					</p>
					<p className="whitespace-pre-wrap break-words">{comment.body}</p>
				</li>
			))}
		</ul>
	);
}
