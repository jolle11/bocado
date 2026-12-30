import { format } from "date-fns";
import { BarChart3 } from "lucide-react";
import { formatWater } from "#/components/meal-form/fields";
import { WeeklyStatsSkeleton } from "#/components/skeletons";
import { useDateLocale, useT } from "#/lib/i18n";
import { MEAL_TYPES, type MealType } from "#/lib/types";
import {
	formatMinutes,
	MAIN_MEALS,
	type WeeklyStats,
} from "#/lib/weekly-stats";

/** La misma inicial que en el calendario. */
function useDayInitial() {
	const t = useT();
	return (day: Date) => t.common.weekdayInitials[(day.getDay() + 6) % 7];
}

export function WeeklyStatsCard({
	stats,
	waterGoalMl,
	isLoading = false,
}: {
	stats: WeeklyStats;
	waterGoalMl: number | null;
	isLoading?: boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const dayInitial = useDayInitial();
	if (isLoading) {
		return <WeeklyStatsSkeleton />;
	}

	const maxWater = Math.max(
		waterGoalMl ?? 0,
		...stats.days.map((day) => day.waterMl),
		1,
	);
	const typicalMeals = MAIN_MEALS.filter((type) => stats.typicalTimes[type]);
	const skipped = MAIN_MEALS.filter((type) => stats.skippedMainMeals[type] > 0);

	return (
		<section
			className="flex flex-col gap-4 rounded-3xl border bg-card p-5"
			aria-label={t.weeklyStats.label}
		>
			<div className="flex items-center gap-3">
				<div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
					<BarChart3 className="size-5" />
				</div>
				<div>
					<p className="font-bold font-display text-xl leading-tight">
						{t.weeklyStats.daysLogged(stats.daysLogged, stats.elapsedDays)}
					</p>
					<p className="flex flex-wrap gap-x-3 text-muted-foreground text-xs">
						<span>{t.weeklyStats.meals(stats.meals)}</span>
						{stats.unfinished > 0 && (
							<span>{t.weeklyStats.unfinished(stats.unfinished)}</span>
						)}
					</p>
				</div>
			</div>

			<div>
				<div className="mb-2 flex flex-wrap items-baseline gap-x-4 text-muted-foreground text-xs">
					<span className="mr-auto font-medium text-foreground text-sm">
						{t.weeklyStats.water}
					</span>
					<span>
						{t.weeklyStats.averagePerDay(formatWater(stats.averageWaterMl))}
					</span>
					{stats.daysMeetingWaterGoal !== null && (
						<span className="first-letter:uppercase">
							{t.weeklyStats.goalDays(
								stats.daysMeetingWaterGoal,
								stats.elapsedDays,
							)}
						</span>
					)}
				</div>
				<ul className="relative flex h-24 items-end gap-1.5">
					{waterGoalMl && (
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-0 border-sky-500/60 border-t border-dashed"
							style={{ bottom: `${(waterGoalMl / maxWater) * 100}%` }}
						/>
					)}
					{stats.days.map((day) => (
						<li
							key={day.date.toISOString()}
							aria-label={`${format(day.date, "EEEE", { locale })}: ${formatWater(day.waterMl)}`}
							className="flex h-full flex-1 flex-col justify-end"
						>
							<div
								className={`rounded-t-md ${
									day.future
										? "bg-muted"
										: waterGoalMl && day.waterMl >= waterGoalMl
											? "bg-sky-500"
											: "bg-sky-500/45"
								}`}
								style={{
									height: `${Math.max(day.future ? 4 : 2, (day.waterMl / maxWater) * 100)}%`,
								}}
							/>
						</li>
					))}
				</ul>
				<div className="mt-1 flex gap-1.5">
					{stats.days.map((day) => (
						<span
							key={day.date.toISOString()}
							className="flex-1 text-center text-muted-foreground text-xs"
						>
							{dayInitial(day.date)}
						</span>
					))}
				</div>
			</div>

			<MealTimesChart stats={stats} />

			{typicalMeals.length > 0 && (
				<dl className="grid grid-cols-3 gap-2">
					{typicalMeals.map((type) => (
						<div key={type}>
							<dt className="text-muted-foreground text-xs">
								{t.mealTypes[type]}
							</dt>
							<dd className="font-bold font-display text-lg">
								{stats.typicalTimes[type]}
							</dd>
						</div>
					))}
				</dl>
			)}
			<p className="text-muted-foreground text-xs">
				{skipped.length === 0
					? t.weeklyStats.noneSkipped
					: t.weeklyStats.skipped(
							skipped
								.map(
									(type) =>
										`${t.mealTypes[type]} (${stats.skippedMainMeals[type]})`,
								)
								.join(", "),
						)}
			</p>
		</section>
	);
}

const MEAL_COLORS: Record<MealType, string> = {
	desayuno: "bg-amber-500",
	almuerzo: "bg-lime-500",
	comida: "bg-emerald-600",
	merienda: "bg-violet-500",
	cena: "bg-sky-600",
	snack: "bg-rose-500",
};

const CHART_START = 6 * 60;
const CHART_END = 24 * 60;

function position(minutes: number) {
	const clamped = Math.min(CHART_END, Math.max(CHART_START, minutes));
	return ((clamped - CHART_START) / (CHART_END - CHART_START)) * 100;
}

/** A qué hora comes cada día: un punto por comida en una línea de 6:00 a 24:00. */
function MealTimesChart({ stats }: { stats: WeeklyStats }) {
	const t = useT();
	const dayInitial = useDayInitial();
	const usedTypes = MEAL_TYPES.filter((type) =>
		stats.days.some((day) => day.mealTimes.some((m) => m.type === type)),
	);
	if (usedTypes.length === 0) return null;

	return (
		<div>
			<p className="mb-2 font-medium text-sm">{t.weeklyStats.mealTimes}</p>
			<div className="grid grid-cols-[1.25rem_1fr] items-center gap-x-2 gap-y-1.5">
				{stats.days.map((day) => (
					<div key={day.date.toISOString()} className="contents">
						<span className="text-muted-foreground text-xs">
							{dayInitial(day.date)}
						</span>
						<div className="relative h-3">
							<div className="absolute inset-x-0 top-1/2 h-px bg-border" />
							{day.mealTimes.map((meal) => (
								<span
									key={`${meal.type}-${meal.minutes}`}
									title={`${t.mealTypes[meal.type]}, ${formatMinutes(meal.minutes)}`}
									className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${MEAL_COLORS[meal.type]}`}
									style={{ left: `${position(meal.minutes)}%` }}
								/>
							))}
						</div>
					</div>
				))}
				<span />
				<div className="flex justify-between text-muted-foreground text-xs tabular-nums">
					{[6, 12, 18, 24].map((hour) => (
						<span key={hour}>{formatMinutes(hour * 60)}</span>
					))}
				</div>
			</div>
			<ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-xs">
				{usedTypes.map((type) => (
					<li key={type} className="flex items-center gap-1">
						<span className={`size-2 rounded-full ${MEAL_COLORS[type]}`} />
						{t.mealTypes[type]}
					</li>
				))}
			</ul>
		</div>
	);
}
