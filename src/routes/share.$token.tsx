import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useHydrated } from "@tanstack/react-router";
import {
	addDays,
	addMonths,
	addWeeks,
	eachDayOfInterval,
	endOfDay,
	endOfMonth,
	endOfWeek,
	format,
	isAfter,
	isBefore,
	isSameDay,
	startOfDay,
	startOfMonth,
	startOfWeek,
	subDays,
	subMonths,
	subWeeks,
} from "date-fns";
import { useState } from "react";
import { Wordmark } from "#/components/brand";
import { DisplayControls } from "#/components/display-controls";
import { MealCard } from "#/components/meal-card";
import { CommentBubbles } from "#/components/meal-context";
import { MonthGrid } from "#/components/month-grid";
import { PeriodNavigator } from "#/components/period-navigator";
import { QueryError } from "#/components/query-error";
import { ReportControls, ReportDays } from "#/components/report-view";
import { SaveToPanel } from "#/components/save-to-panel";
import { ShareCommentForm } from "#/components/share-comment-form";
import { MealListSkeleton } from "#/components/skeletons";
import { SegmentedControl } from "#/components/ui/segmented";
import { WeeklyStatsCard } from "#/components/weekly-stats-card";
import { parseDayParam, toDayParam, validDayParam } from "#/lib/day-param";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	getSharedDiary,
	getSharedMeals,
	type PublicComment,
} from "#/lib/share-fn";
import { type Meal, normalizeEntryType, type ShareComment } from "#/lib/types";
import { getWeeklyStats } from "#/lib/weekly-stats";

const VIEWS = ["day", "week", "month", "report"] as const;
type View = (typeof VIEWS)[number];

export const Route = createFileRoute("/share/$token")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	validateSearch: (
		search: Record<string, unknown>,
	): { view?: View; date?: string; from?: string; to?: string } => ({
		view: VIEWS.find((view) => view === search.view),
		date: validDayParam(search.date),
		from: validDayParam(search.from),
		to: validDayParam(search.to),
	}),
	loader: ({ params }) => getSharedDiary({ data: { token: params.token } }),
	// Cambiar de vista o de día no vuelve a pedir el enlace.
	shouldReload: ({ cause }) => cause !== "stay",
	component: SharePage,
});

interface ShareContext {
	token: string;
	comments: PublicComment[];
	/** Ya se sabe qué comidas hay (y qué días están vacíos). */
	isLoaded: boolean;
	isLoading: boolean;
	addComment: (comment: PublicComment) => void;
}

function asShareComments(comments: PublicComment[]): ShareComment[] {
	return comments.map((comment) => ({
		...comment,
		user: "",
		share_link: "",
	}));
}

function mealsOfDay(meals: Meal[], day: Date) {
	return meals
		.filter((meal) => isSameDay(new Date(meal.eaten_at), day))
		.sort((a, b) => Date.parse(a.eaten_at) - Date.parse(b.eaten_at));
}

function SharePage() {
	const data = Route.useLoaderData();
	const { token } = Route.useParams();
	const t = useT();
	// Los días dependen de la zona horaria de quien mira, no de la del servidor.
	const hydrated = useHydrated();

	if (!data.found) {
		return (
			<main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
				<div className="flex justify-end">
					<DisplayControls />
				</div>
				<div className="flex flex-1 flex-col items-center justify-center gap-2 px-2 text-center">
					<h1 className="font-bold text-3xl">
						{"rateLimited" in data
							? t.share.tooManyVisits
							: t.share.invalidLink}
					</h1>
					<p className="text-muted-foreground">
						{"rateLimited" in data
							? t.share.waitMinute
							: "expired" in data && data.expired
								? t.share.expired
								: t.share.notFound}
					</p>
				</div>
			</main>
		);
	}

	if (!hydrated) {
		return (
			<main className="mx-auto w-full max-w-lg px-4 py-5 md:max-w-3xl md:py-8">
				<MealListSkeleton />
			</main>
		);
	}

	return <SharedDiary key={token} data={data} token={token} />;
}

/** Comidas compartidas entre dos días, según la zona horaria de quien mira. */
function useSharedMeals(token: string, from: Date, to: Date, enabled: boolean) {
	const range = {
		from: startOfDay(from).toISOString(),
		to: endOfDay(to).toISOString(),
	};
	return useQuery({
		queryKey: ["shared_meals", token, range],
		queryFn: () => getSharedMeals({ data: { token, ...range } }),
		enabled,
		staleTime: 60_000,
	});
}

function SharedDiary({
	data,
	token,
}: {
	data: Extract<Awaited<ReturnType<typeof getSharedDiary>>, { found: true }>;
	token: string;
}) {
	const [comments, setComments] = useState(data.comments);
	const t = useT();
	const locale = useDateLocale();
	const from = data.visibleFrom ? startOfDay(new Date(data.visibleFrom)) : null;
	const until = data.visibleUntil
		? startOfDay(new Date(data.visibleUntil))
		: null;
	const today = startOfDay(new Date());
	const initialDay =
		from && isBefore(today, from)
			? from
			: until && isAfter(today, until)
				? until
				: today;
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const updateSearch = (patch: typeof search) =>
		navigate({
			search: (prev) => ({ ...prev, ...patch }),
			replace: true,
			resetScroll: false,
		});
	const view = search.view ?? "day";
	const anchor = clampToVisible(
		search.date ? parseDayParam(search.date) : initialDay,
	);
	const reportRange = {
		from: search.from
			? parseDayParam(search.from)
			: startOfWeek(initialDay, { weekStartsOn: 1 }),
		to: search.to
			? parseDayParam(search.to)
			: endOfWeek(initialDay, { weekStartsOn: 1 }),
	};

	// El calendario del mes incluye también la semana y el día elegidos.
	const diary = useSharedMeals(
		token,
		startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 }),
		endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 }),
		view !== "report",
	);
	const reportFrom =
		from && isBefore(reportRange.from, from) ? from : reportRange.from;
	const reportTo =
		until && isAfter(reportRange.to, until) ? until : reportRange.to;
	const report = useSharedMeals(
		token,
		reportFrom,
		reportTo,
		view === "report" && !isAfter(reportFrom, reportTo),
	);
	const active = view === "report" ? report : diary;
	const meals = diary.data ?? [];
	const share: ShareContext = {
		token,
		comments,
		isLoaded: Boolean(diary.data),
		isLoading: diary.isLoading,
		addComment: (comment) => setComments((current) => [...current, comment]),
	};

	function inVisiblePeriod(day: Date) {
		const date = startOfDay(day);
		return (
			(!from || !isBefore(date, from)) && (!until || !isAfter(date, until))
		);
	}

	function clampToVisible(day: Date) {
		if (from && isBefore(day, from)) return from;
		if (until && isAfter(day, until)) return until;
		return day;
	}

	const move = (next: Date) =>
		updateSearch({ date: toDayParam(clampToVisible(next)) });

	const visiblePeriod =
		from || until
			? `${from ? format(from, t.dates.dateShort, { locale }) : t.common.start} – ${
					until ? format(until, t.dates.dateShort, { locale }) : t.common.today
				}`
			: t.share.wholeDiary;

	return (
		<main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-5 px-4 py-5 md:max-w-3xl md:py-8 print:max-w-none">
			<div className="flex items-center justify-between print:hidden">
				<Wordmark />
				<DisplayControls />
			</div>
			<header className="rounded-3xl bg-hero p-6 text-hero-foreground md:p-8 print:p-0">
				<h1 className="font-bold text-3xl lg:text-4xl">
					{t.share.diaryOf(data.ownerName ?? "")}
				</h1>
				<p className="mt-1 text-sm">{visiblePeriod}</p>
			</header>
			<div className="flex justify-end">
				<SaveToPanel token={token} ownerName={data.ownerName ?? ""} />
			</div>

			<SegmentedControl
				className="print:hidden"
				legend={t.share.views}
				value={view}
				onChange={(next) =>
					updateSearch({ view: next === "day" ? undefined : next })
				}
				options={[
					{ value: "day", label: t.share.viewDay },
					{ value: "week", label: t.share.viewWeek },
					{ value: "month", label: t.share.viewMonth },
					{ value: "report", label: t.share.viewReport },
				]}
			/>

			{active.isError && !active.data && (
				<QueryError onRetry={() => active.refetch()} />
			)}

			{view === "day" && (
				<DayView
					share={share}
					meals={meals}
					day={anchor}
					onPrevious={() => move(subDays(anchor, 1))}
					onNext={() => move(addDays(anchor, 1))}
					canPrevious={inVisiblePeriod(subDays(anchor, 1))}
					canNext={inVisiblePeriod(addDays(anchor, 1))}
				/>
			)}
			{view === "week" && (
				<WeekView
					share={share}
					meals={meals}
					anchor={anchor}
					onPrevious={() => move(subWeeks(anchor, 1))}
					onNext={() => move(addWeeks(anchor, 1))}
					canPrevious={
						!from || isAfter(startOfWeek(anchor, { weekStartsOn: 1 }), from)
					}
					canNext={
						!until || isBefore(endOfWeek(anchor, { weekStartsOn: 1 }), until)
					}
					inVisiblePeriod={inVisiblePeriod}
				/>
			)}
			{view === "month" && (
				<MonthView
					share={share}
					meals={meals}
					selectedDay={anchor}
					onSelect={move}
					onPrevious={() => move(subMonths(anchor, 1))}
					onNext={() => move(addMonths(anchor, 1))}
					canPrevious={
						!from || isAfter(startOfMonth(anchor), startOfMonth(from))
					}
					canNext={
						!until || isBefore(startOfMonth(anchor), startOfMonth(until))
					}
					inVisiblePeriod={inVisiblePeriod}
				/>
			)}
			{view === "report" && (
				<>
					<ReportControls
						from={reportRange.from}
						to={reportRange.to}
						min={from}
						max={until}
						onChange={(range) =>
							updateSearch({
								from: toDayParam(range.from),
								to: toDayParam(range.to),
							})
						}
					/>
					{report.isLoading && <MealListSkeleton />}
					{report.data && (
						<ReportDays
							meals={report.data}
							comments={comments}
							from={reportFrom}
							to={reportTo}
						/>
					)}
				</>
			)}
		</main>
	);
}

interface Navigation {
	onPrevious: () => void;
	onNext: () => void;
	canPrevious: boolean;
	canNext: boolean;
}

function Navigator({ title, ...navigation }: Navigation & { title: string }) {
	const t = useT();
	return (
		<PeriodNavigator
			title={title}
			previousLabel={t.share.previousPeriod}
			nextLabel={t.share.nextPeriod}
			{...navigation}
		/>
	);
}

function MealList({
	meals,
	empty,
	share,
}: {
	meals: Meal[];
	empty: string;
	share: ShareContext;
}) {
	const t = useT();
	if (meals.length === 0) {
		if (share.isLoading) return <MealListSkeleton />;
		if (!share.isLoaded) return null;
		return (
			<p className="rounded-3xl border border-input border-dashed py-8 text-center text-muted-foreground text-sm">
				{empty}
			</p>
		);
	}
	return (
		<div className="flex flex-col gap-3">
			{meals.map((meal) => {
				const mealComments = share.comments.filter(
					(comment) => comment.meal === meal.id,
				);
				return (
					<div key={meal.id} className="flex flex-col gap-2">
						<MealCard meal={meal} comments={asShareComments(mealComments)} />
						<CommentBubbles comments={mealComments} className="ml-4" />
						<ShareCommentForm
							token={share.token}
							meal={meal.id}
							day={format(new Date(meal.eaten_at), "yyyy-MM-dd")}
							label={
								normalizeEntryType(meal.entry_type) === "meal"
									? t.share.commentMeal
									: t.share.commentEntry
							}
							onAdded={share.addComment}
						/>
					</div>
				);
			})}
		</div>
	);
}

function DayComments({ share, day }: { share: ShareContext; day: Date }) {
	const dayKey = format(day, "yyyy-MM-dd");
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<CommentBubbles
				comments={share.comments.filter(
					(comment) => comment.day === dayKey && !comment.meal,
				)}
			/>
			<ShareCommentForm
				// Al cambiar de día no se arrastra lo escrito para otro.
				key={dayKey}
				token={share.token}
				day={dayKey}
				label={t.share.commentDay}
				onAdded={share.addComment}
			/>
		</div>
	);
}

function DayView({
	meals,
	day,
	share,
	...navigation
}: Navigation & {
	share: ShareContext;
	meals: Meal[];
	day: Date;
}) {
	const t = useT();
	const locale = useDateLocale();
	return (
		<>
			<Navigator
				title={format(day, t.dates.dayLongYear, { locale })}
				{...navigation}
			/>
			<MealList
				share={share}
				meals={mealsOfDay(meals, day)}
				empty={t.common.noMealsThisDay}
			/>
			<DayComments share={share} day={day} />
		</>
	);
}

function WeekView({
	meals,
	anchor,
	inVisiblePeriod,
	share,
	...navigation
}: Navigation & {
	share: ShareContext;
	meals: Meal[];
	anchor: Date;
	inVisiblePeriod: (day: Date) => boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const start = startOfWeek(anchor, { weekStartsOn: 1 });
	const end = endOfWeek(anchor, { weekStartsOn: 1 });
	const today = startOfDay(new Date());
	const days = eachDayOfInterval({ start, end }).filter(
		(day) =>
			inVisiblePeriod(day) &&
			(day <= today || mealsOfDay(meals, day).length > 0),
	);
	const stats = getWeeklyStats({
		meals: meals.filter((meal) => {
			const date = new Date(meal.eaten_at);
			return !isBefore(date, start) && !isAfter(date, end);
		}),
		weekStart: start,
		today,
		isVisible: inVisiblePeriod,
	});

	return (
		<>
			<Navigator
				title={`${format(start, t.dates.dayShort, { locale })} – ${format(end, t.dates.dateShort, { locale })}`}
				{...navigation}
			/>
			<WeeklyStatsCard
				stats={stats}
				waterGoalMl={null}
				isLoading={share.isLoading}
			/>
			{days.map((day) => {
				const dayMeals = mealsOfDay(meals, day);
				return (
					<section key={day.toISOString()} className="flex flex-col gap-3">
						<h2 className="font-bold text-lg first-letter:uppercase">
							{format(day, t.dates.weekdayDay, { locale })}
						</h2>
						{dayMeals.length > 0 || share.isLoading ? (
							<MealList share={share} meals={dayMeals} empty="" />
						) : (
							<p className="text-muted-foreground text-sm">
								{share.isLoaded && t.common.noMeals}
							</p>
						)}
						<DayComments share={share} day={day} />
					</section>
				);
			})}
		</>
	);
}

function MonthView({
	meals,
	selectedDay,
	onSelect,
	inVisiblePeriod,
	share,
	...navigation
}: Navigation & {
	share: ShareContext;
	meals: Meal[];
	selectedDay: Date;
	onSelect: (day: Date) => void;
	inVisiblePeriod: (day: Date) => boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const month = startOfMonth(selectedDay);

	return (
		<>
			<div className="rounded-3xl border bg-card p-3 md:p-5">
				<Navigator
					title={format(month, t.dates.monthYear, { locale })}
					{...navigation}
				/>
				<div className="mt-3">
					<MonthGrid
						month={month}
						meals={meals}
						selectedDay={selectedDay}
						onSelect={onSelect}
						isAvailable={inVisiblePeriod}
					/>
				</div>
			</div>
			<section className="flex flex-col gap-3">
				<h2 className="font-bold text-xl first-letter:uppercase">
					{format(selectedDay, t.dates.dayLong, { locale })}
				</h2>
				<MealList
					share={share}
					meals={mealsOfDay(meals, selectedDay)}
					empty={t.common.noMealsThisDay}
				/>
				<DayComments share={share} day={selectedDay} />
			</section>
		</>
	);
}
