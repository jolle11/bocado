import { format, isAfter, startOfDay, subDays } from "date-fns";
import { type Meal, normalizeEntryType } from "./types";

export interface Streaks {
	/** Días seguidos con alguna comida, contando hasta hoy (o ayer si hoy aún no hay). */
	logging: number;
	/** Mejor racha de registro dentro del periodo cargado. */
	bestLogging: number;
	/** Días seguidos cumpliendo el objetivo de agua; null si no hay objetivo. */
	water: number | null;
	bestWater: number | null;
}

function dayKey(date: Date) {
	return format(date, "yyyy-MM-dd");
}

function currentStreak(days: Set<string>, today: Date) {
	let cursor = startOfDay(today);
	// Si hoy todavía no cuenta, la racha sigue viva desde ayer.
	if (!days.has(dayKey(cursor))) cursor = subDays(cursor, 1);
	let count = 0;
	while (days.has(dayKey(cursor))) {
		count += 1;
		cursor = subDays(cursor, 1);
	}
	return count;
}

function bestStreak(days: Set<string>, from: Date, today: Date) {
	let best = 0;
	let run = 0;
	for (
		let cursor = startOfDay(from);
		!isAfter(cursor, today);
		cursor = new Date(
			cursor.getFullYear(),
			cursor.getMonth(),
			cursor.getDate() + 1,
		)
	) {
		if (days.has(dayKey(cursor))) {
			run += 1;
			best = Math.max(best, run);
		} else {
			run = 0;
		}
	}
	return best;
}

export function getStreaks({
	meals,
	today,
	from,
	waterGoalMl = null,
}: {
	meals: Meal[];
	today: Date;
	/** Primer día del periodo cargado, para la mejor racha. */
	from: Date;
	waterGoalMl?: number | null;
}): Streaks {
	const loggedDays = new Set<string>();
	const waterByDay = new Map<string, number>();
	for (const meal of meals) {
		const key = dayKey(new Date(meal.eaten_at));
		const type = normalizeEntryType(meal.entry_type);
		if (type === "meal") loggedDays.add(key);
		if (type === "water") {
			waterByDay.set(key, (waterByDay.get(key) ?? 0) + (meal.water_ml ?? 0));
		}
	}

	let water: number | null = null;
	let bestWater: number | null = null;
	if (waterGoalMl && waterGoalMl > 0) {
		const goalDays = new Set(
			[...waterByDay.entries()]
				.filter(([, ml]) => ml >= waterGoalMl)
				.map(([key]) => key),
		);
		water = currentStreak(goalDays, today);
		bestWater = bestStreak(goalDays, from, today);
	}

	return {
		logging: currentStreak(loggedDays, today),
		bestLogging: bestStreak(loggedDays, from, today),
		water,
		bestWater,
	};
}
