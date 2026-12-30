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
import { DiaryHeader } from "#/components/diary-tabs";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { PeriodNavigator } from "#/components/period-navigator";
import { QueryError } from "#/components/query-error";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { WeeklyStatsCard } from "#/components/weekly-stats-card";
import { useHotkey } from "#/lib/composer";
import { parseDayParam, toDayParam, validDayParam } from "#/lib/day-param";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { useWaterGoalPreference } from "#/lib/preferences";
import { useDeleteMeal, useMealsInRange } from "#/lib/queries";
import { useToday } from "#/lib/use-today";
import { getWeeklyStats } from "#/lib/weekly-stats";

export const Route = createFileRoute("/_app/week")({
	validateSearch: (search: Record<string, unknown>): { date?: string } => ({
		date: validDayParam(search.date),
	}),
	component: WeekPage,
});

function WeekPage() {
	const today = useToday();
	const { date } = Route.useSearch();
	const navigate = Route.useNavigate();
	const anchor = date ? parseDayParam(date) : today;
	const moveWeeks = (weeks: number) =>
		navigate({
			search: (prev) => {
				const next = addWeeks(
					prev.date ? parseDayParam(prev.date) : today,
					weeks,
				);
				return {
					...prev,
					date: isSameWeek(next, today, { weekStartsOn: 1 })
						? undefined
						: toDayParam(next),
				};
			},
			replace: true,
			resetScroll: false,
		});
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
	useHotkey("ArrowLeft", () => moveWeeks(-1));
	useHotkey("ArrowRight", () => moveWeeks(1));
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
	// Los días que aún no han llegado solo aparecen si ya tienen algo apuntado.
	const days = weeklyStats.days
		.map((day) => ({
			date: day.date,
			meals: (meals ?? []).filter((meal) =>
				isSameDay(new Date(meal.eaten_at), day.date),
			),
		}))
		.filter((day) => day.date <= today || day.meals.length > 0);

	return (
		<div className="flex flex-col gap-5 md:gap-6">
			<DiaryHeader />
			<PeriodNavigator
				className="rounded-3xl border bg-card p-3"
				title={`${format(weekStart, t.dates.dayShort, { locale })} – ${format(weekEnd, t.dates.dateShort, { locale })}`}
				previousLabel={t.diary.previousWeek}
				nextLabel={t.diary.nextWeek}
				onPrevious={() => moveWeeks(-1)}
				onNext={() => moveWeeks(1)}
			>
				{!isCurrentWeek && (
					<Button
						variant="secondary"
						size="xs"
						className="mt-1.5"
						onClick={() =>
							navigate({
								search: (prev) => ({ ...prev, date: undefined }),
								replace: true,
								resetScroll: false,
							})
						}
					>
						{t.diary.backToThisWeek}
					</Button>
				)}
			</PeriodNavigator>

			<ExtraSummary
				stats={extraStats}
				period="week"
				isLoading={isLoading || isPreviousLoading}
			/>

			<WeeklyStatsCard
				stats={weeklyStats}
				waterGoalMl={waterGoalMl}
				isLoading={isLoading}
			/>

			{isError && !meals && <QueryError onRetry={() => refetch()} />}
			<div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:gap-6">
				{days.map((day) => (
					<section
						key={day.date.toISOString()}
						className="flex min-w-0 flex-col gap-3"
					>
						<h2
							className={`font-bold text-lg first-letter:uppercase ${
								isSameDay(day.date, today)
									? "underline decoration-4 decoration-brand underline-offset-4"
									: ""
							}`}
						>
							{format(day.date, t.dates.weekdayDay, { locale })}
						</h2>
						{isLoading ? (
							<MealListSkeleton count={2} />
						) : day.meals.length === 0 ? (
							<p className="text-muted-foreground text-sm">
								{t.common.noMeals}
							</p>
						) : (
							day.meals.map((meal) => (
								<MealCard
									key={meal.id}
									meal={meal}
									onDelete={(id) => deleteMeal.mutate(id)}
								/>
							))
						)}
					</section>
				))}
			</div>
		</div>
	);
}
