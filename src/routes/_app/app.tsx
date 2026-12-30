import { createFileRoute, Link } from "@tanstack/react-router";
import { endOfWeek, isSameDay, startOfWeek, subDays, subWeeks } from "date-fns";
import { CircleAlert, CloudOff, MessageCircle, Repeat2 } from "lucide-react";
import { Plate } from "#/components/brand";
import { DayPlates } from "#/components/day-plates";
import { DaySummary } from "#/components/day-summary";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { useAuth } from "#/lib/auth";
import { useComposer } from "#/lib/composer";
import { useT } from "#/lib/i18n";
import { discardFailedMeals, retryFailedMeals } from "#/lib/offline-queue";
import { useWaterGoalPreference } from "#/lib/preferences";
import {
	useDeleteMeal,
	useMealsInRange,
	useShareComments,
} from "#/lib/queries";
import { type Meal, normalizeEntryType } from "#/lib/types";
import { useFlushQueue, useQueueCounts } from "#/lib/use-offline-sync";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/app")({ component: TodayPage });

function TodayPage() {
	const { user } = useAuth();
	const today = useToday();
	const weekStart = startOfWeek(today, { weekStartsOn: 1 });
	// Una sola consulta sirve para hoy, para ayer y para los extras de la semana.
	const {
		data: recentMeals,
		isLoading: isLoadingMeals,
		isError,
		refetch,
	} = useMealsInRange(
		subWeeks(weekStart, 1),
		endOfWeek(today, { weekStartsOn: 1 }),
	);
	const mealsOn = (day: Date) =>
		(recentMeals ?? []).filter((meal) =>
			isSameDay(new Date(meal.eaten_at), day),
		);
	const meals = mealsOn(today);
	const weekExtras = (recentMeals ?? []).filter(
		(meal) =>
			normalizeEntryType(meal.entry_type) === "extra" &&
			new Date(meal.eaten_at) >= weekStart,
	).length;
	const { isLoading: isLoadingComments } = useShareComments();
	// El aviso de comentarios empuja el resto: se enseña todo a la vez.
	const isLoading = isLoadingMeals || isLoadingComments;
	const failed = isError && !recentMeals;
	const deleteMeal = useDeleteMeal();
	const composer = useComposer();
	const { waterGoal } = useWaterGoalPreference();
	const t = useT();

	return (
		<div className="flex flex-col gap-6">
			<DayPlates
				today={today}
				meals={meals}
				onAdd={(mealType) => composer.openNew({ mealType })}
			/>
			<PendingBanner userId={user?.id} />
			{failed && <QueryError onRetry={() => refetch()} />}
			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-8">
				<aside className="flex flex-col gap-4 lg:sticky lg:top-0 lg:col-start-2 lg:row-start-1">
					<DaySummary
						today={today}
						waterMl={waterOf(meals)}
						waterGoalMl={waterGoal.enabled ? waterGoal.ml : null}
						weekExtras={weekExtras}
					/>
					{!isLoading && <UnreadCommentsBanner />}
				</aside>
				<div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1">
					{isLoading && (
						<MealListSkeleton className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" />
					)}

					{!isLoading && !failed && meals.length === 0 && (
						<div className="flex flex-col items-center gap-4 rounded-3xl border border-input border-dashed py-14 px-6 text-center">
							<Plate className="size-16 text-secondary" />
							<p className="text-muted-foreground">{t.today.empty}</p>
						</div>
					)}

					{!isLoading && (
						<>
							<RepeatYesterday
								yesterday={mealsOn(subDays(today, 1))}
								todayMeals={meals}
							/>
							<div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
								{meals.map((meal) => (
									<MealCard
										key={meal.id}
										meal={meal}
										onDelete={(id) => deleteMeal.mutate(id)}
									/>
								))}
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
}

function waterOf(meals: Meal[]) {
	return meals
		.filter((meal) => normalizeEntryType(meal.entry_type) === "water")
		.reduce((total, meal) => total + (meal.water_ml ?? 0), 0);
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
	const candidates = yesterday.filter(
		(meal) =>
			normalizeEntryType(meal.entry_type) === "meal" &&
			!loggedToday.has(meal.meal_type),
	);
	if (candidates.length === 0) return null;

	return (
		<section className="flex flex-col gap-2">
			<h2 className="flex items-center gap-2 font-bold text-lg">
				<Repeat2 className="size-4" /> {t.today.repeatYesterday}
			</h2>
			{/* A sangre hasta el borde de la pantalla. */}
			<div className="-mx-4 flex scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:flex-wrap [&::-webkit-scrollbar]:hidden">
				{candidates.map((meal) => (
					<button
						key={meal.id}
						type="button"
						onClick={() => composer.openNew({ repeat: meal.id })}
						className="flex w-56 shrink-0 flex-col items-start gap-0.5 rounded-2xl border bg-card px-4 py-3 text-left text-sm hover:bg-accent"
					>
						<span className="text-muted-foreground text-xs">
							{t.mealTypes[meal.meal_type]}
						</span>
						<span className="line-clamp-2 w-full">{meal.description}</span>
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
