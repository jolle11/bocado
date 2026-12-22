import { createFileRoute, Link } from "@tanstack/react-router";
import { endOfWeek, format, startOfWeek, subDays, subWeeks } from "date-fns";
import { Check, CloudOff, MessageCircle, Plus, Repeat2 } from "lucide-react";
import { ExtraSummary } from "#/components/extra-summary";
import { MealCard } from "#/components/meal-card";
import { StreaksCard } from "#/components/streaks-card";
import { Button } from "#/components/ui/button";
import { WaterGoalProgress } from "#/components/water-goal-progress";
import { useAuth } from "#/lib/auth";
import { useComposer } from "#/lib/composer";
import { getExtraStats } from "#/lib/extra-stats";
import { useDateLocale, useT } from "#/lib/i18n";
import { useWaterGoalPreference } from "#/lib/preferences";
import {
	useDeleteMeal,
	useMealsInRange,
	useMealsOfDay,
	useShareComments,
} from "#/lib/queries";
import { MEAL_TYPES, type Meal, normalizeEntryType } from "#/lib/types";
import { usePendingCount } from "#/lib/use-offline-sync";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/app")({ component: TodayPage });

function TodayPage() {
	const { user } = useAuth();
	const today = useToday();
	const { data: meals, isLoading } = useMealsOfDay(today);
	const deleteMeal = useDeleteMeal();
	const composer = useComposer();
	const { waterGoal } = useWaterGoalPreference();
	const t = useT();
	const locale = useDateLocale();

	return (
		<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-10">
			<div className="flex flex-col gap-6">
				<header className="pt-2">
					<p className="text-muted-foreground text-sm capitalize">
						{format(today, t.dates.dayLong, { locale })}
					</p>
					<h1 className="font-semibold text-2xl lg:text-3xl">
						{t.today.greeting(user?.name ?? "")} 👋
					</h1>
				</header>

				<UnreadCommentsBanner />
				<PendingBanner userId={user?.id} />

				{waterGoal.enabled && (
					<div className="lg:hidden">
						<WaterGoalProgress
							waterMl={waterOf(meals ?? [])}
							goalMl={waterGoal.ml}
						/>
					</div>
				)}

				{isLoading && (
					<p className="text-muted-foreground text-sm">{t.common.loading}</p>
				)}

				{!isLoading && (meals?.length ?? 0) === 0 && (
					<div className="flex flex-col items-center gap-4 rounded-xl border border-border border-dashed py-16 text-center">
						<p className="text-muted-foreground">{t.today.empty}</p>
						<Button type="button" onClick={() => composer.openNew()}>
							<Plus className="size-4" /> {t.common.addMeal}
						</Button>
					</div>
				)}

				<RepeatYesterday today={today} todayMeals={meals ?? []} />

				<div className="lg:hidden">
					<StreaksCard today={today} />
				</div>

				<div className="grid gap-4 xl:grid-cols-2">
					{meals?.map((meal) => (
						<MealCard
							key={meal.id}
							meal={meal}
							onDelete={(id) => deleteMeal.mutate(id)}
						/>
					))}
				</div>
			</div>
			<TodaySummary
				meals={meals ?? []}
				today={today}
				waterGoalMl={waterGoal.enabled ? waterGoal.ml : null}
			/>
		</div>
	);
}

function waterOf(meals: Meal[]) {
	return meals
		.filter((meal) => normalizeEntryType(meal.entry_type) === "water")
		.reduce((total, meal) => total + (meal.water_ml ?? 0), 0);
}

function TodaySummary({
	meals,
	today,
	waterGoalMl,
}: {
	meals: Meal[];
	today: Date;
	waterGoalMl: number | null;
}) {
	const composer = useComposer();
	const t = useT();
	const weekStart = startOfWeek(today, { weekStartsOn: 1 });
	const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
	const previousStart = subWeeks(weekStart, 1);
	const previousEnd = endOfWeek(previousStart, { weekStartsOn: 1 });
	const { data: weekMeals, isLoading } = useMealsInRange(weekStart, weekEnd);
	const { data: previousMeals, isLoading: isPreviousLoading } = useMealsInRange(
		previousStart,
		previousEnd,
	);
	const loggedTypes = new Set(
		meals
			.filter((meal) => normalizeEntryType(meal.entry_type) === "meal")
			.map((meal) => meal.meal_type),
	);

	return (
		<aside className="hidden flex-col gap-4 lg:sticky lg:top-0 lg:flex">
			<section className="rounded-2xl border bg-card p-4 shadow-sm">
				<h2 className="mb-3 font-medium text-sm">{t.today.mealsOfToday}</h2>
				<ul className="flex flex-col gap-1">
					{MEAL_TYPES.map((type) => {
						const done = loggedTypes.has(type);
						return (
							<li key={type}>
								<button
									type="button"
									disabled={done}
									onClick={() => composer.openNew({ mealType: type })}
									className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-accent disabled:hover:bg-transparent"
								>
									<span className={done ? "text-muted-foreground" : ""}>
										{t.mealTypes[type]}
									</span>
									{done ? (
										<Check className="size-4 text-primary" />
									) : (
										<Plus className="size-4 text-muted-foreground" />
									)}
								</button>
							</li>
						);
					})}
				</ul>
			</section>
			<WaterGoalProgress waterMl={waterOf(meals)} goalMl={waterGoalMl} />
			<StreaksCard today={today} />
			<ExtraSummary
				stats={getExtraStats({
					meals: weekMeals ?? [],
					previousMeals: previousMeals ?? [],
					start: weekStart,
					end: weekEnd,
					previousStart,
					previousEnd,
				})}
				period="week"
				isLoading={isLoading || isPreviousLoading}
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
			className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm hover:bg-primary/10"
		>
			<MessageCircle className="size-5 shrink-0 text-primary" />
			<span className="flex-1">
				{t.today.unreadComments} <strong>{t.today.newComments(unread)}</strong>
			</span>
			<span className="text-primary text-xs">{t.today.view}</span>
		</Link>
	);
}

/** Atajo para repetir lo que comiste ayer y aún no has registrado hoy. */
function RepeatYesterday({
	today,
	todayMeals,
}: {
	today: Date;
	todayMeals: Meal[];
}) {
	const composer = useComposer();
	const t = useT();
	const { data: yesterday } = useMealsOfDay(subDays(today, 1));
	const loggedToday = new Set(
		todayMeals
			.filter((meal) => normalizeEntryType(meal.entry_type) === "meal")
			.map((meal) => meal.meal_type),
	);
	const candidates = (yesterday ?? [])
		.filter(
			(meal) =>
				normalizeEntryType(meal.entry_type) === "meal" &&
				!loggedToday.has(meal.meal_type),
		)
		.reverse();
	if (candidates.length === 0) return null;

	return (
		<section className="flex flex-col gap-2">
			<h2 className="flex items-center gap-1.5 font-medium text-muted-foreground text-sm">
				<Repeat2 className="size-4" /> {t.today.repeatYesterday}
			</h2>
			{/* A sangre hasta el borde de la pantalla, con margen vertical para no recortar las sombras. */}
			<div className="-mx-4 -mt-4 -mb-10 flex scroll-px-4 gap-2 overflow-x-auto px-4 pt-4 pb-10 [scrollbar-width:none] lg:flex-wrap [&::-webkit-scrollbar]:hidden">
				{candidates.map((meal) => (
					<button
						key={meal.id}
						type="button"
						onClick={() => composer.openNew({ repeat: meal.id })}
						className="flex max-w-56 shrink-0 flex-col items-start rounded-xl border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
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
	const pending = usePendingCount(userId);
	const t = useT();
	if (!pending) return null;
	return (
		<p className="flex items-center gap-3 rounded-xl border border-dashed p-3 text-muted-foreground text-sm">
			<CloudOff className="size-5 shrink-0" />
			{t.today.pending(pending)} {t.today.pendingHint}
		</p>
	);
}
