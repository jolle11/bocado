import { createFileRoute, Link } from "@tanstack/react-router";
import {
	addMonths,
	endOfMonth,
	format,
	isSameMonth,
	startOfMonth,
	subMonths,
} from "date-fns";
import { Hash } from "lucide-react";
import type { ReactNode } from "react";
import { DiaryHeader } from "#/components/diary-tabs";
import { PeriodNavigator } from "#/components/period-navigator";
import { QueryError } from "#/components/query-error";
import { TrendsSkeleton } from "#/components/skeletons";
import {
	HungerChart,
	MealTimeRanges,
	MoodBars,
} from "#/components/trends-charts";
import { useHotkey } from "#/lib/composer";
import { parseDayParam, validDayParam } from "#/lib/day-param";
import { useDateLocale, useLanguage, useT } from "#/lib/i18n";
import { useTrendMeals } from "#/lib/queries";
import { getTrends, type Trends } from "#/lib/trends";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/trends")({
	validateSearch: (search: Record<string, unknown>): { month?: string } => ({
		month: validDayParam(`${search.month}-01`)?.slice(0, 7),
	}),
	component: TrendsPage,
});

function TrendsPage() {
	const today = useToday();
	const { month: monthParam } = Route.useSearch();
	const navigate = Route.useNavigate();
	const month = monthParam
		? parseDayParam(`${monthParam}-01`)
		: startOfMonth(today);
	const moveMonths = (months: number) =>
		navigate({
			search: (prev) => {
				const next = addMonths(
					prev.month ? parseDayParam(`${prev.month}-01`) : startOfMonth(today),
					months,
				);
				return {
					...prev,
					month:
						next >= startOfMonth(today) ? undefined : format(next, "yyyy-MM"),
				};
			},
			replace: true,
			resetScroll: false,
		});
	const previousStart = subMonths(month, 1);
	const monthEnd = endOfMonth(month);
	const { data, isLoading, isError, refetch } = useTrendMeals(
		previousStart,
		monthEnd,
	);
	const t = useT();
	const locale = useDateLocale();
	const isCurrent = isSameMonth(month, today);
	useHotkey("ArrowLeft", () => moveMonths(-1));
	useHotkey("ArrowRight", () => moveMonths(1));

	return (
		<div className="flex flex-col gap-5 lg:gap-6">
			<DiaryHeader />
			<PeriodNavigator
				className="rounded-3xl border bg-card p-3"
				title={format(month, t.dates.monthYear, { locale })}
				previousLabel={t.diary.previousMonth}
				nextLabel={t.diary.nextMonth}
				onPrevious={() => moveMonths(-1)}
				onNext={() => moveMonths(1)}
				canNext={!isCurrent}
			/>

			{isLoading && <TrendsSkeleton />}
			{isError && !data && <QueryError onRetry={() => refetch()} />}
			{data && (
				<TrendsView
					trends={getTrends({
						meals: data,
						start: month,
						end: monthEnd,
						today,
						previousStart,
						previousEnd: endOfMonth(previousStart),
					})}
				/>
			)}
		</div>
	);
}

function TrendsView({ trends }: { trends: Trends }) {
	const t = useT();
	const language = useLanguage();
	const score = (value: number) =>
		value.toLocaleString(language, { maximumFractionDigits: 1 });
	const hasScores = trends.hunger !== null || trends.fullness !== null;

	return (
		<>
			<dl className="grid grid-flow-col auto-cols-fr gap-3">
				<Tile
					label={t.streaks.logging}
					value={String(trends.daysLogged)}
					detail={t.trends.outOf(trends.elapsedDays)}
				/>
				{trends.hunger !== null && (
					<Tile
						label={t.trends.averageHunger}
						value={score(trends.hunger)}
						detail={t.trends.outOf(5)}
					/>
				)}
				{trends.fullness !== null && (
					<Tile
						label={t.trends.averageFullness}
						value={score(trends.fullness)}
						detail={t.trends.outOf(5)}
					/>
				)}
			</dl>

			{!hasScores && trends.moods.length === 0 && (
				<p className="rounded-3xl border border-input border-dashed px-6 py-10 text-center text-muted-foreground text-sm">
					{t.trends.noData}
				</p>
			)}

			{hasScores && (
				<Panel title={t.trends.byDay}>
					<HungerChart days={trends.days} />
				</Panel>
			)}

			<div className="grid gap-5 md:grid-cols-2 md:items-start">
				{trends.mealTimes.length > 0 && (
					<Panel title={t.weeklyStats.mealTimes}>
						<MealTimeRanges times={trends.mealTimes} />
					</Panel>
				)}
				{trends.moods.length > 0 && (
					<Panel title={t.context.mood}>
						<MoodBars moods={trends.moods} />
					</Panel>
				)}
				{trends.tags.length > 0 && (
					<Panel title={t.form.tags}>
						<ul className="flex flex-wrap gap-2">
							{trends.tags.map(({ tag, count }) => (
								<li key={tag}>
									<Link
										to="/history"
										search={{ tag }}
										className="flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm hover:bg-accent"
									>
										<Hash className="size-3" />
										{tag}
										<span className="text-muted-foreground">{count}</span>
									</Link>
								</li>
							))}
						</ul>
					</Panel>
				)}
			</div>
		</>
	);
}

function Tile({
	label,
	value,
	detail,
}: {
	label: string;
	value: string;
	detail: string;
}) {
	return (
		<div className="flex flex-col justify-between gap-2 rounded-3xl border bg-card p-4">
			<dt className="text-muted-foreground text-xs first-letter:uppercase">
				{label}
			</dt>
			<dd className="font-bold text-2xl">
				{value}{" "}
				<span className="font-normal text-muted-foreground text-xs">
					{detail}
				</span>
			</dd>
		</div>
	);
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="min-w-0 rounded-3xl border bg-card p-5">
			<h2 className="mb-4 font-bold text-lg">{title}</h2>
			{children}
		</section>
	);
}
