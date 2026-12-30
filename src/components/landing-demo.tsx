import { DayPlates } from "#/components/day-plates";
import { MealCard } from "#/components/meal-card";
import { ShareLinkForm } from "#/components/settings/share-section";
import { WaterGoalProgress } from "#/components/water-goal-progress";
import { useT } from "#/lib/i18n";
import { EMPTY_MEAL_CONTEXT, type Meal, type MealType } from "#/lib/types";

const DEMO_DAY = new Date(2026, 8, 25);

function demoMeal(
	meal_type: MealType,
	hour: number,
	minute: number,
	description: string,
	extra: Partial<Meal> = {},
): Meal {
	const eaten_at = new Date(2026, 8, 25, hour, minute).toISOString();
	return {
		id: meal_type,
		user: "",
		description,
		photo_url: "",
		photo_key: "",
		photos: [],
		entry_type: "meal",
		meal_type,
		eaten_at,
		created: eaten_at,
		updated: eaten_at,
		...EMPTY_MEAL_CONTEXT,
		...extra,
	};
}

/** La pantalla Hoy de verdad, con datos de ejemplo y sin poder tocarla. */
export function TodayDemo() {
	const t = useT();
	const meals = [
		demoMeal("desayuno", 8, 30, t.landing.phoneBreakfastTitle, {
			mood: "bien",
			hunger_before: 3,
		}),
		demoMeal("comida", 14, 15, t.landing.phoneLunchTitle, {
			hunger_before: 4,
			fullness_after: 4,
		}),
	];
	return (
		<div role="img" aria-label={t.landing.heroArt}>
			<div inert aria-hidden="true" className="flex flex-col gap-3">
				<DayPlates as="p" today={DEMO_DAY} meals={meals} onAdd={() => {}} />
				<WaterGoalProgress waterMl={750} goalMl={2000} />
				{meals.map((meal) => (
					<MealCard key={meal.id} meal={meal} comments={[]} />
				))}
			</div>
		</div>
	);
}

/** Las opciones reales de un enlace para compartir. */
export function ShareDemo() {
	const t = useT();
	return (
		<div role="img" aria-label={t.settings.shareTitle}>
			<div
				inert
				aria-hidden="true"
				className="flex flex-col gap-4 rounded-3xl border bg-card p-5"
			>
				<ShareLinkForm onCreate={() => {}} />
			</div>
		</div>
	);
}
