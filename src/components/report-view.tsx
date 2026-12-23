import { eachDayOfInterval, format, isAfter, isSameDay } from "date-fns";
import { Printer } from "lucide-react";
import { formatWater } from "#/components/meal-form/fields";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { type Messages, useDateLocale, useT } from "#/lib/i18n";
import { type Meal, normalizeEntryType, normalizeTags } from "#/lib/types";

export interface ReportComment {
	id: string;
	meal: string;
	day: string;
	author_name: string;
	body: string;
}

function toInput(date: Date) {
	return format(date, "yyyy-MM-dd");
}

function fromInput(value: string) {
	const [y, m, d] = value.split("-").map(Number);
	return new Date(y, m - 1, d);
}

/** Controles de rango + botón de imprimir; se ocultan al imprimir. */
export function ReportControls({
	from,
	to,
	min,
	max,
	onChange,
}: {
	from: Date;
	to: Date;
	min?: Date | null;
	max?: Date | null;
	onChange: (range: { from: Date; to: Date }) => void;
}) {
	const t = useT();
	return (
		<div className="flex flex-wrap items-end gap-3 print:hidden">
			<div className="grid gap-1.5">
				<Label htmlFor="report-from">{t.common.from}</Label>
				<Input
					id="report-from"
					type="date"
					value={toInput(from)}
					min={min ? toInput(min) : undefined}
					max={toInput(to)}
					onChange={(event) =>
						event.target.value &&
						onChange({ from: fromInput(event.target.value), to })
					}
				/>
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor="report-to">{t.common.to}</Label>
				<Input
					id="report-to"
					type="date"
					value={toInput(to)}
					min={toInput(from)}
					max={max ? toInput(max) : undefined}
					onChange={(event) =>
						event.target.value &&
						onChange({ from, to: fromInput(event.target.value) })
					}
				/>
			</div>
			<Button type="button" onClick={() => window.print()}>
				<Printer className="size-4" />
				{t.report.print}
			</Button>
		</div>
	);
}

function contextText(meal: Meal, t: Messages) {
	return [
		meal.hunger_before
			? `${t.context.hunger(meal.hunger_before)} (${t.hungerLevels[meal.hunger_before]})`
			: "",
		meal.fullness_after
			? `${t.context.fullness(meal.fullness_after)} (${t.hungerLevels[meal.fullness_after]})`
			: "",
		meal.mood ? t.moods[meal.mood] : "",
		meal.place ? t.context.at(meal.place) : "",
		meal.company ? t.context.with(meal.company) : "",
		...normalizeTags(meal.tags).map((tag) => `#${tag}`),
	]
		.filter(Boolean)
		.join(" · ");
}

/** Listado compacto por días, pensado para imprimir o guardar como PDF. */
export function ReportDays({
	meals,
	comments = [],
	from,
	to,
}: {
	meals: Meal[];
	comments?: ReportComment[];
	from: Date;
	to: Date;
}) {
	const t = useT();
	const locale = useDateLocale();
	if (isAfter(from, to)) return null;
	const days = eachDayOfInterval({ start: from, end: to });
	const sorted = [...meals].sort(
		(a, b) => new Date(a.eaten_at).getTime() - new Date(b.eaten_at).getTime(),
	);

	return (
		<div className="flex flex-col gap-5 print:gap-3 print:text-[11pt]">
			{days.map((day) => {
				const dayKey = format(day, "yyyy-MM-dd");
				const ofDay = sorted.filter((meal) =>
					isSameDay(new Date(meal.eaten_at), day),
				);
				const water = ofDay
					.filter((meal) => normalizeEntryType(meal.entry_type) === "water")
					.reduce((total, meal) => total + (meal.water_ml ?? 0), 0);
				const entries = ofDay.filter(
					(meal) => normalizeEntryType(meal.entry_type) !== "water",
				);
				const dayComments = comments.filter(
					(comment) => comment.day === dayKey && !comment.meal,
				);
				return (
					<section key={dayKey} className="break-inside-avoid">
						<h2 className="flex items-baseline justify-between border-b pb-1 font-bold text-lg">
							<span className="block first-letter:uppercase">
								{format(day, t.dates.dayLongYear, { locale })}
							</span>
							<span className="font-normal text-muted-foreground text-xs">
								{water > 0
									? t.report.water(formatWater(water))
									: t.report.noWater}
							</span>
						</h2>
						{entries.length === 0 ? (
							<p className="py-2 text-muted-foreground text-xs">
								{t.report.noEntries}
							</p>
						) : (
							<ul className="divide-y">
								{entries.map((meal) => {
									const isMeal = normalizeEntryType(meal.entry_type) === "meal";
									const context = contextText(meal, t);
									const mealComments = comments.filter(
										(comment) => comment.meal === meal.id,
									);
									return (
										<li
											key={meal.id}
											className="grid grid-cols-[3.5rem_1fr] gap-2 py-2 text-sm"
										>
											<span className="text-muted-foreground tabular-nums">
												{format(new Date(meal.eaten_at), "HH:mm")}
											</span>
											<div>
												<p>
													<span className="font-medium">
														{isMeal
															? (t.mealTypes[meal.meal_type] ?? meal.meal_type)
															: t.entryTypes.extra}
														:
													</span>{" "}
													<span className="whitespace-pre-wrap">
														{meal.description}
													</span>
												</p>
												{meal.unfinished && (
													<p className="text-amber-700 text-xs dark:text-amber-400">
														{t.common.notFinished}
														{meal.unfinished_note
															? ` — ${meal.unfinished_note}`
															: ""}
													</p>
												)}
												{context && (
													<p className="text-muted-foreground text-xs">
														{context}
													</p>
												)}
												{mealComments.map((comment) => (
													<p
														key={comment.id}
														className="mt-1 border-primary/40 border-l-2 pl-2 text-xs"
													>
														<span className="font-medium">
															{comment.author_name || t.common.nutritionist}:
														</span>{" "}
														{comment.body}
													</p>
												))}
											</div>
										</li>
									);
								})}
							</ul>
						)}
						{dayComments.map((comment) => (
							<p
								key={comment.id}
								className="mt-1 border-primary/40 border-l-2 pl-2 text-xs"
							>
								<span className="font-medium">
									{comment.author_name || t.common.nutritionist}:
								</span>{" "}
								{comment.body}
							</p>
						))}
					</section>
				);
			})}
		</div>
	);
}
