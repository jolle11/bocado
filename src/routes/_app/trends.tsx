import { createFileRoute, Link } from "@tanstack/react-router";
import {
	addMonths,
	endOfMonth,
	format,
	isSameMonth,
	startOfMonth,
	subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Hash } from "lucide-react";
import { type ReactNode, useState } from "react";
import { DiaryHeader } from "#/components/diary-tabs";
import { QueryError } from "#/components/query-error";
import {
	HungerChart,
	MealTimeRanges,
	MoodBars,
} from "#/components/trends-charts";
import { Button } from "#/components/ui/button";
import { useHotkey } from "#/lib/composer";
import { useDateLocale, useLanguage, useT } from "#/lib/i18n";
import { useTrendMeals } from "#/lib/queries";
import { getTrends, type Trends } from "#/lib/trends";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/trends")({
	component: TrendsPage,
});

function TrendsPage() {
	const today = useToday();
	const [month, setMonth] = useState(() => startOfMonth(today));
	const previousStart = subMonths(month, 1);
	const monthEnd = endOfMonth(month);
	const { data, isLoading, isError, refetch } = useTrendMeals(
		previousStart,
		monthEnd,
	);
	const t = useT();
	const locale = useDateLocale();
	const isCurrent = isSameMonth(month, today);
	const next = () =>
		setMonth((date) => (isSameMonth(date, today) ? date : addMonths(date, 1)));
	const previous = () => setMonth((date) => subMonths(date, 1));
	useHotkey("ArrowLeft", previous);
	useHotkey("ArrowRight", next);

	return (
		<div className="flex flex-col gap-5 lg:mx-auto lg:w-full lg:max-w-5xl lg:gap-6">
			<DiaryHeader />
			<div className="flex items-center justify-between rounded-3xl border bg-card p-3">
				<Button
					variant="ghost"
					size="icon"
					onClick={previous}
					aria-label={t.diary.previousMonth}
					title={t.diary.previousMonthTitle}
				>
					<ChevronLeft className="size-5" />
				</Button>
				<p className="font-bold font-display text-xl first-letter:uppercase">
					{format(month, t.dates.monthYear, { locale })}
				</p>
				<Button
					variant="ghost"
					size="icon"
					disabled={isCurrent}
					onClick={next}
					aria-label={t.diary.nextMonth}
					title={t.diary.nextMonthTitle}
				>
					<ChevronRight className="size-5" />
				</Button>
			</div>

			{isLoading && (
				<p className="text-muted-foreground text-sm">{t.common.loading}</p>
			)}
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
	const score = (value: number | null) =>
		value === null
			? "—"
			: value.toLocaleString(language, { maximumFractionDigits: 1 });
	const hasScores = trends.hunger !== null || trends.fullness !== null;

	return (
		<>
			<dl className="grid grid-cols-3 gap-3">
				<Tile
					label={t.streaks.logging}
					value={`${trends.daysLogged}`}
					detail={`/ ${trends.elapsedDays}`}
				/>
				<Tile
					label={t.trends.averageHunger}
					value={score(trends.hunger)}
					detail={trends.hunger === null ? "" : t.trends.outOfFive}
				/>
				<Tile
					label={t.trends.averageFullness}
					value={score(trends.fullness)}
					detail={trends.fullness === null ? "" : t.trends.outOfFive}
				/>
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
