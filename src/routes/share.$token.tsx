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
	isSameMonth,
	startOfDay,
	startOfMonth,
	startOfWeek,
	subDays,
	subMonths,
	subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Plate, Wordmark } from "#/components/brand";
import { DisplayControls } from "#/components/display-controls";
import { MealCard } from "#/components/meal-card";
import { CommentBubbles } from "#/components/meal-context";
import { QueryError } from "#/components/query-error";
import { ReportControls, ReportDays } from "#/components/report-view";
import { SaveToPanel } from "#/components/save-to-panel";
import { ShareCommentForm } from "#/components/share-comment-form";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { WeeklyStatsCard } from "#/components/weekly-stats-card";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	getSharedDiary,
	getSharedMeals,
	type PublicComment,
} from "#/lib/share-fn";
import type { Meal, ShareComment } from "#/lib/types";
import { getWeeklyStats } from "#/lib/weekly-stats";

export const Route = createFileRoute("/share/$token")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	loader: ({ params }) => getSharedDiary({ data: { token: params.token } }),
	component: SharePage,
});

type View = "day" | "week" | "month" | "report";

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
	return meals.filter((meal) => isSameDay(new Date(meal.eaten_at), day));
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
	const [view, setView] = useState<View>("day");
	const [anchor, setAnchor] = useState(initialDay);
	const [reportRange, setReportRange] = useState(() => ({
		from: startOfWeek(initialDay, { weekStartsOn: 1 }),
		to: endOfWeek(initialDay, { weekStartsOn: 1 }),
	}));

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

	function move(next: Date) {
		if (from && isBefore(next, from)) {
			setAnchor(from);
			return;
		}
		if (until && isAfter(next, until)) {
			setAnchor(until);
			return;
		}
		setAnchor(next);
	}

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
			<header className="rounded-[2rem] bg-hero p-6 text-hero-foreground md:p-8 print:p-0">
				<h1 className="font-bold text-3xl md:text-5xl">
					{t.share.diaryOf(data.ownerName ?? "")}
				</h1>
				<p className="mt-1 text-sm">{visiblePeriod}</p>
			</header>
			<div className="flex justify-end">
				<SaveToPanel token={token} ownerName={data.ownerName ?? ""} />
			</div>

			<div className="grid grid-cols-4 rounded-full bg-muted p-1 print:hidden">
				{[
					{ value: "day", label: t.share.viewDay },
					{ value: "week", label: t.share.viewWeek },
					{ value: "month", label: t.share.viewMonth },
					{ value: "report", label: t.share.viewReport },
				].map((option) => (
					<button
						key={option.value}
						type="button"
						onClick={() => setView(option.value as View)}
						className={`rounded-full px-2 py-2 text-center text-sm ${
							view === option.value
								? "bg-primary font-bold text-primary-foreground"
								: "text-muted-foreground"
						}`}
					>
						{option.label}
					</button>
				))}
			</div>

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
						onChange={setReportRange}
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

function Navigator({
	title,
	onPrevious,
	onNext,
	canPrevious,
	canNext,
}: {
	title: string;
	onPrevious: () => void;
	onNext: () => void;
	canPrevious: boolean;
	canNext: boolean;
}) {
	const t = useT();
	return (
		<div className="flex items-center justify-between">
			<Button
				variant="ghost"
				size="icon"
				onClick={onPrevious}
				disabled={!canPrevious}
				aria-label={t.share.previousPeriod}
			>
				<ChevronLeft className="size-5" />
			</Button>
			<p className="font-bold font-display text-lg first-letter:uppercase">
				{title}
			</p>
			<Button
				variant="ghost"
				size="icon"
				onClick={onNext}
				disabled={!canNext}
				aria-label={t.share.nextPeriod}
			>
				<ChevronRight className="size-5" />
			</Button>
		</div>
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
							label={t.share.commentMeal}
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
}: {
	share: ShareContext;
	meals: Meal[];
	day: Date;
	onPrevious: () => void;
	onNext: () => void;
	canPrevious: boolean;
	canNext: boolean;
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
}: {
	share: ShareContext;
	meals: Meal[];
	anchor: Date;
	inVisiblePeriod: (day: Date) => boolean;
	onPrevious: () => void;
	onNext: () => void;
	canPrevious: boolean;
	canNext: boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const start = startOfWeek(anchor, { weekStartsOn: 1 });
	const end = endOfWeek(anchor, { weekStartsOn: 1 });
	const days = eachDayOfInterval({ start, end }).filter(inVisiblePeriod);
	const stats = getWeeklyStats({
		meals: meals.filter((meal) => {
			const date = new Date(meal.eaten_at);
			return !isBefore(date, start) && !isAfter(date, end);
		}),
		weekStart: start,
		today: startOfDay(new Date()),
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
						<div className="flex items-center justify-between border-border border-b pb-2">
							<h2 className="font-bold text-lg first-letter:uppercase">
								{format(day, t.dates.weekdayDay, { locale })}
							</h2>
							<span className="text-muted-foreground text-xs">
								{dayMeals.length || "—"}
							</span>
						</div>
						{dayMeals.length > 0 || share.isLoading ? (
							<MealList share={share} meals={dayMeals} empty="" />
						) : (
							<p className="py-1 text-muted-foreground text-xs">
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
}: {
	share: ShareContext;
	meals: Meal[];
	selectedDay: Date;
	onSelect: (day: Date) => void;
	inVisiblePeriod: (day: Date) => boolean;
	onPrevious: () => void;
	onNext: () => void;
	canPrevious: boolean;
	canNext: boolean;
}) {
	const t = useT();
	const locale = useDateLocale();
	const month = startOfMonth(selectedDay);
	const calendarStart = startOfWeek(month, { weekStartsOn: 1 });
	const calendarEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
	const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

	return (
		<>
			<div className="rounded-3xl border bg-card p-3 md:p-5">
				<Navigator
					title={format(month, t.dates.monthYear, { locale })}
					{...navigation}
				/>
				<div className="mt-2 grid grid-cols-7">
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
						const count = mealsOfDay(meals, day).length;
						const selected = isSameDay(day, selectedDay);
						const available = inVisiblePeriod(day);
						return (
							<button
								key={day.toISOString()}
								type="button"
								onClick={() => onSelect(day)}
								disabled={!available}
								className={`relative flex aspect-square flex-col items-center justify-center rounded-full text-sm ${
									selected
										? `text-primary-foreground ${count > 0 ? "" : "bg-primary"}`
										: !available
											? "text-muted-foreground/20"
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
