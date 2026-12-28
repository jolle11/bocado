import { createFileRoute } from "@tanstack/react-router";
import {
	addMonths,
	eachDayOfInterval,
	endOfMonth,
	endOfWeek,
	format,
	isSameDay,
	isSameMonth,
	startOfMonth,
	startOfWeek,
	subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Plate } from "#/components/brand";
import { DiaryHeader } from "#/components/diary-tabs";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import { Kbd } from "#/components/shortcuts-dialog";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { useComposer, useHotkey } from "#/lib/composer";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { useDeleteMeal, useMealsInRange } from "#/lib/queries";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/calendar")({
	component: CalendarPage,
});

function CalendarPage() {
	const today = useToday();
	const [month, setMonth] = useState(startOfMonth(today));
	const [selectedDay, setSelectedDay] = useState(today);
	const calendarStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
	const calendarEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
	const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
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
	useHotkey("ArrowLeft", () => setMonth((date) => subMonths(date, 1)));
	useHotkey("ArrowRight", () => setMonth((date) => addMonths(date, 1)));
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
		<div className="flex flex-col gap-5 lg:mx-auto lg:w-full lg:max-w-5xl lg:gap-6">
			<DiaryHeader />

			<div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
				<div className="flex flex-col gap-5 lg:sticky lg:top-0">
					<div className="rounded-3xl border bg-card p-3 lg:p-5">
						<div className="mb-3 flex items-center justify-between">
							<Button
								variant="ghost"
								size="icon"
								onClick={() => setMonth((date) => subMonths(date, 1))}
								aria-label={t.diary.previousMonth}
								title={t.diary.previousMonthTitle}
							>
								<ChevronLeft className="size-5" />
							</Button>
							<button
								type="button"
								className="inline-block font-bold font-display text-xl first-letter:uppercase"
								onClick={() => {
									setMonth(startOfMonth(today));
									setSelectedDay(today);
								}}
							>
								{format(month, t.dates.monthYear, { locale })}
								<span className="mt-1 hidden items-center justify-center gap-1 font-normal text-muted-foreground text-xs normal-case lg:flex">
									<Kbd>←</Kbd>
									<Kbd>→</Kbd> {t.diary.changeMonthHint}
								</span>
							</button>
							<Button
								variant="ghost"
								size="icon"
								onClick={() => setMonth((date) => addMonths(date, 1))}
								aria-label={t.diary.nextMonth}
								title={t.diary.nextMonthTitle}
							>
								<ChevronRight className="size-5" />
							</Button>
						</div>
						<div className="grid grid-cols-7">
							{t.common.weekdayInitials.map((day, index) => (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: initials can repeat (e.g. M, M).
									key={index}
									className="pb-2 text-center font-medium text-muted-foreground text-xs"
								>
									{day}
								</div>
							))}
							{days.map((day) => {
								const count = (meals ?? []).filter((meal) =>
									isSameDay(new Date(meal.eaten_at), day),
								).length;
								const selected = isSameDay(day, selectedDay);
								return (
									<button
										key={day.toISOString()}
										type="button"
										onClick={() => setSelectedDay(day)}
										className={`relative flex aspect-square flex-col lg:aspect-auto lg:h-14 items-center justify-center rounded-full text-sm ${
											selected
												? `text-primary-foreground ${count > 0 ? "" : "bg-primary"}`
												: isSameMonth(day, month)
													? "hover:bg-accent"
													: "text-muted-foreground/40"
										}`}
										aria-label={format(day, t.dates.dayMonth, { locale })}
									>
										{count > 0 && (
											<Plate
												bitten
												className={`absolute inset-0 m-auto size-[min(100%,2.75rem)] ${
													selected ? "text-primary" : "text-brand"
												} ${isSameMonth(day, month) ? "" : "opacity-40"}`}
											/>
										)}
										<span
											className={`relative ${count > 0 && !selected ? "font-bold text-brand-foreground" : ""}`}
										>
											{format(day, "d")}
										</span>
									</button>
								);
							})}
						</div>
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
								composer.openNew({ date: format(selectedDay, "yyyy-MM-dd") })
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
