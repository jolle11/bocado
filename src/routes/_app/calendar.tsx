import { createFileRoute } from "@tanstack/react-router";
import {
	addMonths,
	endOfMonth,
	endOfWeek,
	format,
	isSameDay,
	isSameMonth,
	startOfMonth,
	startOfWeek,
	subMonths,
} from "date-fns";
import { Plus } from "lucide-react";
import { DiaryHeader } from "#/components/diary-tabs";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { MonthGrid } from "#/components/month-grid";
import { PeriodNavigator } from "#/components/period-navigator";
import { QueryError } from "#/components/query-error";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { useComposer, useHotkey } from "#/lib/composer";
import { parseDayParam, toDayParam, validDayParam } from "#/lib/day-param";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { useDeleteMeal, useMealsInRange } from "#/lib/queries";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/calendar")({
	validateSearch: (search: Record<string, unknown>): { date?: string } => ({
		date: validDayParam(search.date),
	}),
	component: CalendarPage,
});

function CalendarPage() {
	const today = useToday();
	const { date } = Route.useSearch();
	const navigate = Route.useNavigate();
	const selectedDay = date ? parseDayParam(date) : today;
	const month = startOfMonth(selectedDay);
	const select = (next: (current: Date) => Date) =>
		navigate({
			search: (prev) => {
				const day = next(prev.date ? parseDayParam(prev.date) : today);
				return {
					...prev,
					date: isSameDay(day, today) ? undefined : toDayParam(day),
				};
			},
			replace: true,
			resetScroll: false,
		});
	// Al cambiar de mes se elige su día 1, o hoy si se vuelve al actual.
	const moveMonths = (months: number) =>
		select((current) => {
			const next = startOfMonth(addMonths(current, months));
			return isSameMonth(next, today) ? today : next;
		});
	const calendarStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
	const calendarEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
	const {
		data: meals,
		isLoading,
		isError,
		refetch,
	} = useMealsInRange(calendarStart, calendarEnd);
	const failed = isError && !meals;
	const monthStart = startOfMonth(month);
	const monthEnd = endOfMonth(month);
	const previousMonthStart = startOfMonth(subMonths(month, 1));
	const previousMonthEnd = endOfMonth(previousMonthStart);
	const { data: previousMeals, isLoading: isPreviousLoading } = useMealsInRange(
		previousMonthStart,
		previousMonthEnd,
	);
	const deleteMeal = useDeleteMeal();
	const composer = useComposer();
	const t = useT();
	const locale = useDateLocale();
	useHotkey("ArrowLeft", () => moveMonths(-1));
	useHotkey("ArrowRight", () => moveMonths(1));
	const extraStats = getExtraStats({
		meals: meals ?? [],
		previousMeals: previousMeals ?? [],
		today,
		start: monthStart,
		end: monthEnd,
		previousStart: previousMonthStart,
		previousEnd: previousMonthEnd,
	});
	const selectedMeals = (meals ?? []).filter((meal) =>
		isSameDay(new Date(meal.eaten_at), selectedDay),
	);

	return (
		<div className="flex flex-col gap-5 lg:gap-6">
			<DiaryHeader />

			<div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
				<div className="flex flex-col gap-5 lg:sticky lg:top-0">
					<div className="rounded-3xl border bg-card p-3 lg:p-5">
						<PeriodNavigator
							className="mb-3"
							title={format(month, t.dates.monthYear, { locale })}
							previousLabel={t.diary.previousMonth}
							nextLabel={t.diary.nextMonth}
							onPrevious={() => moveMonths(-1)}
							onNext={() => moveMonths(1)}
						/>
						<MonthGrid
							month={month}
							meals={meals ?? []}
							selectedDay={selectedDay}
							onSelect={(day) => select(() => day)}
						/>
					</div>

					<ExtraSummary
						stats={extraStats}
						period="month"
						isLoading={isLoading || isPreviousLoading}
					/>
				</div>

				<section className="flex flex-col gap-3">
					<div className="flex items-center justify-between gap-2">
						<h2 className="font-bold text-xl first-letter:uppercase">
							{format(selectedDay, t.dates.dayLong, { locale })}
						</h2>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								composer.openNew({ date: toDayParam(selectedDay) })
							}
						>
							<Plus className="size-4" /> {t.common.add}
						</Button>
					</div>
					{isLoading && <MealListSkeleton count={2} />}
					{failed && <QueryError onRetry={() => refetch()} />}
					{!isLoading && !failed && selectedMeals.length === 0 && (
						<p className="rounded-3xl border border-input border-dashed py-8 text-center text-muted-foreground text-sm">
							{t.common.noMealsThisDay}
						</p>
					)}
					{selectedMeals.map((meal) => (
						<MealCard
							key={meal.id}
							meal={meal}
							onDelete={(id) => deleteMeal.mutate(id)}
						/>
					))}
				</section>
			</div>
		</div>
	);
}
