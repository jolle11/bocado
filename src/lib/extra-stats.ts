import {
	addDays,
	differenceInCalendarDays,
	endOfDay,
	format,
	isWithinInterval,
	min,
} from "date-fns";
import type { Meal } from "./types";
import { normalizeEntryType } from "./types";

export interface ExtraStats {
	extras: number;
	daysWithoutExtras: number;
	totalDays: number;
	difference: number;
	/** El periodo está en curso: `difference` compara solo los días transcurridos. */
	partial: boolean;
}

function extrasInRange(meals: Meal[], start: Date, end: Date) {
	if (start > end) return [];
	return meals.filter(
		(meal) =>
			normalizeEntryType(meal.entry_type) === "extra" &&
			isWithinInterval(new Date(meal.eaten_at), { start, end }),
	);
}

export function getExtraStats({
	meals,
	previousMeals,
	start,
	end,
	previousStart,
	previousEnd,
	today,
}: {
	meals: Meal[];
	previousMeals: Meal[];
	start: Date;
	end: Date;
	previousStart: Date;
	previousEnd: Date;
	/** Los días que aún no han llegado no cuentan. */
	today: Date;
}): ExtraStats {
	const totalDays = Math.max(
		0,
		differenceInCalendarDays(min([end, today]), start) + 1,
	);
	const extras = extrasInRange(meals, start, end);
	const previousExtras = extrasInRange(
		previousMeals,
		previousStart,
		// A mitad de periodo se compara con los mismos días del anterior.
		totalDays < differenceInCalendarDays(end, start) + 1
			? min([previousEnd, endOfDay(addDays(previousStart, totalDays - 1))])
			: previousEnd,
	);
	const daysWithExtras = new Set(
		extras.map((meal) => format(new Date(meal.eaten_at), "yyyy-MM-dd")),
	).size;

	return {
		extras: extras.length,
		daysWithoutExtras: Math.max(0, totalDays - daysWithExtras),
		totalDays,
		partial: totalDays < differenceInCalendarDays(end, start) + 1,
		difference: extras.length - previousExtras.length,
	};
}
