import { createFileRoute } from "@tanstack/react-router";
import {
	addWeeks,
	endOfWeek,
	format,
	isSameDay,
	isSameWeek,
	startOfWeek,
	subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { DiaryHeader } from "#/components/diary-tabs";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import { Kbd } from "#/components/shortcuts-dialog";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { WeeklyStatsCard } from "#/components/weekly-stats-card";
import { useHotkey } from "#/lib/composer";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { useWaterGoalPreference } from "#/lib/preferences";
import { useDeleteMeal, useMealsInRange } from "#/lib/queries";
import { useToday } from "#/lib/use-today";
import { getWeeklyStats } from "#/lib/weekly-stats";

export const Route = createFileRoute("/_app/week")({
	component: WeekPage,
});

function WeekPage() {
	const today = useToday();
	const [anchor, setAnchor] = useState(today);
	const { waterGoal } = useWaterGoalPreference();
	const waterGoalMl = waterGoal.enabled ? waterGoal.ml : null;
	const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });
	const weekEnd = endOfWeek(anchor, { weekStartsOn: 1 });
	const isCurrentWeek = isSameWeek(anchor, today, { weekStartsOn: 1 });
	const {
		data: meals,
		isLoading,
		isError,
		refetch,
	} = useMealsInRange(weekStart, weekEnd);
	const previousWeekStart = subWeeks(weekStart, 1);
	const previousWeekEnd = endOfWeek(previousWeekStart, { weekStartsOn: 1 });
	const { data: previousMeals, isLoading: isPreviousLoading } = useMealsInRange(
		previousWeekStart,
		previousWeekEnd,
	);
	const deleteMeal = useDeleteMeal();
	const t = useT();
	const locale = useDateLocale();
	useHotkey("ArrowLeft", () => setAnchor((date) => subWeeks(date, 1)));
	useHotkey("ArrowRight", () => setAnchor((date) => addWeeks(date, 1)));
	const extraStats = getExtraStats({
		meals: meals ?? [],
		previousMeals: previousMeals ?? [],
		today,
		start: weekStart,
		end: weekEnd,
		previousStart: previousWeekStart,
		previousEnd: previousWeekEnd,
	});
	const weeklyStats = getWeeklyStats({
		meals: meals ?? [],
		weekStart,
		today,
		waterGoalMl,
	});
	const days = weeklyStats.days.map((day) => day.date);

	return (
		<div className="flex flex-col gap-5 md:mx-auto md:w-full md:max-w-5xl md:gap-6">
			<DiaryHeader />
			<div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:items-center md:gap-6">
				<div className="flex items-center justify-between rounded-3xl border bg-card p-3">
					<Button
						variant="ghost"
						size="icon"
						onClick={() => setAnchor((date) => subWeeks(date, 1))}
						aria-label={t.diary.previousWeek}
						title={t.diary.previousWeekTitle}
					>
						<ChevronLeft className="size-5" />
					</Button>
					<div className="text-center">
						<p className="font-bold font-display text-xl">
							{format(weekStart, t.dates.dayShort, { locale })} –{" "}
							{format(weekEnd, t.dates.dateShort, { locale })}
						</p>
						{!isCurrentWeek && (
							<button
								type="button"
								onClick={() => setAnchor(today)}
								className="mt-1.5 rounded-full bg-secondary px-3 py-1 font-bold text-secondary-foreground text-xs"
							>
								{t.diary.backToThisWeek}
							</button>
						)}
						<p className="mt-1 hidden items-center justify-center gap-1 text-muted-foreground text-xs md:flex">
							<Kbd>←</Kbd>
							<Kbd>→</Kbd> {t.diary.changeWeekHint}
						</p>
					</div>
					<Button
						variant="ghost"
						size="icon"
						onClick={() => setAnchor((date) => addWeeks(date, 1))}
						aria-label={t.diary.nextWeek}
						title={t.diary.nextWeekTitle}
					>
						<ChevronRight className="size-5" />
					</Button>
				</div>

				<ExtraSummary
					stats={extraStats}
					period="week"
					isLoading={isLoading || isPreviousLoading}
				/>
			</div>

			<WeeklyStatsCard
				stats={weeklyStats}
				waterGoalMl={waterGoalMl}
				isLoading={isLoading}
			/>

			{isError && !meals && <QueryError onRetry={() => refetch()} />}
			<div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:gap-6">
				{days.map((day) => {
					const dayMeals = (meals ?? []).filter((meal) =>
						isSameDay(new Date(meal.eaten_at), day),
					);
					return (
						<section
							key={day.toISOString()}
							className="flex flex-col gap-3 min-w-0"
						>
							<div className="flex items-center justify-between border-border border-b pb-2">
								<h2
									className={`font-bold text-lg first-letter:uppercase ${
										isSameDay(day, today)
											? "underline decoration-4 decoration-brand underline-offset-4"
											: ""
									}`}
								>
									{format(day, t.dates.weekdayDay, { locale })}
								</h2>
								<span className="text-muted-foreground text-xs">
									{dayMeals.length || "—"}
								</span>
							</div>
							{isLoading ? (
								<MealListSkeleton count={day > today ? 0 : 2} />
							) : dayMeals.length === 0 ? (
								<p className="py-1 text-muted-foreground text-xs">
									{t.common.noMeals}
								</p>
							) : (
								dayMeals.map((meal) => (
									<MealCard
										key={meal.id}
										meal={meal}
										onDelete={(id) => deleteMeal.mutate(id)}
									/>
								))
							)}
						</section>
					);
				})}
			</div>
		</div>
	);
}
