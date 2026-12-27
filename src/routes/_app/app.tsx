import { createFileRoute, Link } from "@tanstack/react-router";
import {
	endOfWeek,
	format,
	isSameDay,
	startOfWeek,
	subDays,
	subWeeks,
} from "date-fns";
import {
	CircleAlert,
	CloudOff,
	MessageCircle,
	Plus,
	Repeat2,
} from "lucide-react";
import { Plate } from "#/components/brand";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import { QuickWater } from "#/components/quick-water";
import { StreaksCard } from "#/components/streaks-card";
import { Button } from "#/components/ui/button";
import { WaterGoalProgress } from "#/components/water-goal-progress";
import { useAuth } from "#/lib/auth";
import { useComposer } from "#/lib/composer";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { discardFailedMeals, retryFailedMeals } from "#/lib/offline-queue";
import { useWaterGoalPreference } from "#/lib/preferences";
import {
	useDeleteMeal,
	useMealsInRange,
	useShareComments,
} from "#/lib/queries";
import { MEAL_TYPES, type Meal, normalizeEntryType } from "#/lib/types";
import { useFlushQueue, useQueueCounts } from "#/lib/use-offline-sync";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/app")({ component: TodayPage });

function TodayPage() {
	const { user } = useAuth();
	const today = useToday();
	const weekStart = startOfWeek(today, { weekStartsOn: 1 });
	// Una sola consulta sirve para hoy, para ayer y para comparar las semanas.
	const {
		data: recentMeals,
		isLoading,
		isError,
		refetch,
	} = useMealsInRange(
		subWeeks(weekStart, 1),
		endOfWeek(today, { weekStartsOn: 1 }),
	);
	const mealsOn = (day: Date) =>
		(recentMeals ?? [])
			.filter((meal) => isSameDay(new Date(meal.eaten_at), day))
			.reverse();
	const meals = mealsOn(today);
	const failed = isError && !recentMeals;
	const deleteMeal = useDeleteMeal();
	const composer = useComposer();
	const { waterGoal } = useWaterGoalPreference();
	const t = useT();

	return (
		<div className="flex flex-col gap-6">
			<DayPlates today={today} meals={meals} userName={user?.name ?? ""} />
			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-8">
				<div className="flex min-w-0 flex-col gap-6">
					<UnreadCommentsBanner />
					<PendingBanner userId={user?.id} />

					{failed && <QueryError onRetry={() => refetch()} />}

					<div className="md:hidden">
						<WaterGoalProgress
							waterMl={waterOf(meals)}
							goalMl={waterGoal.enabled ? waterGoal.ml : null}
						>
							<QuickWater />
						</WaterGoalProgress>
					</div>

					{isLoading && (
						<p className="text-muted-foreground text-sm">{t.common.loading}</p>
					)}

					{!isLoading && !failed && meals.length === 0 && (
						<div className="flex flex-col items-center gap-4 rounded-3xl border border-input border-dashed py-14 text-center">
							<Plate className="size-16 text-secondary" />
							<p className="text-muted-foreground">{t.today.empty}</p>
							<Button
								type="button"
								variant="brand"
								onClick={() => composer.openNew()}
							>
								<Plus className="size-4" /> {t.common.addMeal}
							</Button>
						</div>
					)}

					<RepeatYesterday
						yesterday={mealsOn(subDays(today, 1))}
						todayMeals={meals}
					/>

					<div className="gap-4 md:columns-2 lg:columns-1 xl:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
						{meals.map((meal) => (
							<MealCard
								key={meal.id}
								meal={meal}
								onDelete={(id) => deleteMeal.mutate(id)}
							/>
						))}
					</div>

					<div className="md:hidden">
						<StreaksCard today={today} />
					</div>
				</div>
				<TodaySummary
					meals={meals}
					recentMeals={recentMeals ?? []}
					isLoading={isLoading}
					today={today}
					waterGoalMl={waterGoal.enabled ? waterGoal.ml : null}
				/>
			</div>
		</div>
	);
}

/** The day at a glance: one plate per meal, bitten once it is logged. */
function DayPlates({
	today,
	meals,
	userName,
}: {
	today: Date;
	meals: Meal[];
	userName: string;
}) {
	const composer = useComposer();
	const t = useT();
	const locale = useDateLocale();
	const loggedAt = new Map(
		meals
			.filter((meal) => normalizeEntryType(meal.entry_type) === "meal")
			.sort((a, b) => b.eaten_at.localeCompare(a.eaten_at))
			.map((meal) => [
				meal.meal_type,
				format(new Date(meal.eaten_at), "HH:mm"),
			]),
	);

	return (
		<header className="rounded-[2rem] bg-hero p-5 text-hero-foreground md:p-8">
			<p className="font-medium text-sm first-letter:uppercase">
				{format(today, t.dates.dayLong, { locale })}
			</p>
			<h1 className="mt-1 break-words font-bold text-4xl leading-none md:text-5xl">
				{t.today.greeting(userName)}
			</h1>
			<ul
				className="mt-7 grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-6"
				aria-label={t.today.mealsOfToday}
			>
				{MEAL_TYPES.map((type) => {
					const time = loggedAt.get(type);
					return (
						<li key={type}>
							<button
								type="button"
								disabled={Boolean(time)}
								onClick={() => composer.openNew({ mealType: type })}
								className="group flex w-full flex-col items-center gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-hero-foreground"
							>
								<span className="relative grid size-18 place-items-center lg:size-22">
									<Plate
										bitten={Boolean(time)}
										className={`absolute inset-0 size-full ${time ? "text-plate-done" : "text-plate"}`}
									/>
									{time ? (
										<span className="relative font-bold font-display text-plate-done-foreground tabular-nums">
											{time}
										</span>
									) : (
										<Plus className="relative size-6 transition-transform group-hover:scale-125" />
									)}
								</span>
								<span className="font-bold text-sm">{t.mealTypes[type]}</span>
							</button>
						</li>
					);
				})}
			</ul>
		</header>
	);
}

function waterOf(meals: Meal[]) {
	return meals
		.filter((meal) => normalizeEntryType(meal.entry_type) === "water")
		.reduce((total, meal) => total + (meal.water_ml ?? 0), 0);
}

function TodaySummary({
	meals,
	recentMeals,
	isLoading,
	today,
	waterGoalMl,
}: {
	meals: Meal[];
	/** Entradas de esta semana y la anterior. */
	recentMeals: Meal[];
	isLoading: boolean;
	today: Date;
	waterGoalMl: number | null;
}) {
	const weekStart = startOfWeek(today, { weekStartsOn: 1 });
	const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
	const previousStart = subWeeks(weekStart, 1);
	const previousEnd = endOfWeek(previousStart, { weekStartsOn: 1 });
	return (
		<aside className="hidden gap-4 md:grid md:grid-cols-2 lg:sticky lg:top-0 lg:grid-cols-1 md:max-lg:[&>:last-child:nth-child(odd)]:col-span-2">
			<WaterGoalProgress waterMl={waterOf(meals)} goalMl={waterGoalMl}>
				<QuickWater />
			</WaterGoalProgress>
			<StreaksCard today={today} />
			<ExtraSummary
				stats={getExtraStats({
					meals: recentMeals,
					previousMeals: recentMeals,
					today,
					start: weekStart,
					end: weekEnd,
					previousStart,
					previousEnd,
				})}
				period="week"
				isLoading={isLoading}
			/>
		</aside>
	);
}

function UnreadCommentsBanner() {
	const { data } = useShareComments();
	const unread = (data ?? []).filter((comment) => !comment.read).length;
	const t = useT();
	if (!unread) return null;
	return (
		<Link
			to="/comments"
			className="flex items-center gap-3 rounded-3xl bg-secondary p-4 text-secondary-foreground text-sm hover:bg-accent"
		>
			<MessageCircle className="size-5 shrink-0" />
			<span className="flex-1">
				{t.today.unreadComments} <strong>{t.today.newComments(unread)}</strong>
			</span>
			<span className="font-bold text-sm underline underline-offset-4">
				{t.today.view}
			</span>
		</Link>
	);
}

/** Atajo para repetir lo que comiste ayer y aún no has registrado hoy. */
function RepeatYesterday({
	yesterday,
	todayMeals,
}: {
	yesterday: Meal[];
	todayMeals: Meal[];
}) {
	const composer = useComposer();
	const t = useT();
	const loggedToday = new Set(
		todayMeals
			.filter((meal) => normalizeEntryType(meal.entry_type) === "meal")
			.map((meal) => meal.meal_type),
	);
	const candidates = yesterday
		.filter(
			(meal) =>
				normalizeEntryType(meal.entry_type) === "meal" &&
				!loggedToday.has(meal.meal_type),
		)
		.reverse();
	if (candidates.length === 0) return null;

	return (
		<section className="flex flex-col gap-2">
			<h2 className="flex items-center gap-2 font-bold text-lg">
				<Repeat2 className="size-4" /> {t.today.repeatYesterday}
			</h2>
			{/* A sangre hasta el borde de la pantalla. */}
			<div className="-mx-4  flex scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:flex-wrap [&::-webkit-scrollbar]:hidden">
				{candidates.map((meal) => (
					<button
						key={meal.id}
						type="button"
						onClick={() => composer.openNew({ repeat: meal.id })}
						className="flex max-w-56 shrink-0 flex-col items-start rounded-2xl border bg-card px-4 py-3 text-left text-sm hover:bg-accent"
					>
						<span className="text-muted-foreground text-xs">
							{t.mealTypes[meal.meal_type]}
						</span>
						<span className="w-full truncate">{meal.description}</span>
					</button>
				))}
			</div>
		</section>
	);
}

function PendingBanner({ userId }: { userId: string | undefined }) {
	const { pending, failed } = useQueueCounts(userId);
	const flush = useFlushQueue(userId);
	const t = useT();
	return (
		<>
			{pending > 0 && (
				<p className="flex items-center gap-3 rounded-3xl border border-input border-dashed p-3 text-muted-foreground text-sm">
					<CloudOff className="size-5 shrink-0" />
					{t.today.pending(pending)} {t.today.pendingHint}
				</p>
			)}
			{failed > 0 && userId && (
				<div
					role="alert"
					className="flex flex-wrap items-center gap-3 rounded-3xl border border-destructive/40 p-3 text-sm"
				>
					<CircleAlert className="size-5 shrink-0 text-destructive" />
					<p className="flex-1">{t.today.failed(failed)}</p>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => {
							retryFailedMeals(userId);
							void flush();
						}}
					>
						{t.common.retry}
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => discardFailedMeals(userId)}
					>
						{t.today.discard}
					</Button>
				</div>
			)}
		</>
	);
}
