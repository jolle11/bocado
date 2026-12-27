import {
	eachDayOfInterval,
	format,
	isAfter,
	isWithinInterval,
	min,
} from "date-fns";
import {
	MEAL_TYPES,
	type Meal,
	type MealType,
	MOODS,
	type Mood,
	normalizeEntryType,
	normalizeTags,
} from "./types";
import { formatMinutes, median } from "./weekly-stats";

type TrendMeal = Pick<
	Meal,
	| "eaten_at"
	| "entry_type"
	| "meal_type"
	| "hunger_before"
	| "fullness_after"
	| "mood"
	| "tags"
>;

export interface DayTrend {
	date: Date;
	/** Media del día (1–5) o null si no se anotó. */
	hunger: number | null;
	fullness: number | null;
}

export interface MealTimeTrend {
	type: MealType;
	count: number;
	/** Minutos desde medianoche. */
	earliest: number;
	median: number;
	latest: number;
	label: string;
	/** Minutos de diferencia con la hora habitual del periodo anterior. */
	shift: number | null;
}

export interface Trends {
	days: DayTrend[];
	daysLogged: number;
	elapsedDays: number;
	hunger: number | null;
	fullness: number | null;
	moods: { mood: Mood; count: number }[];
	mealTimes: MealTimeTrend[];
	tags: { tag: string; count: number }[];
}

function average(values: (number | undefined)[]) {
	// 0 significa "sin indicar".
	const given = values.filter((value): value is number => Boolean(value));
	if (given.length === 0) return null;
	return given.reduce((total, value) => total + value, 0) / given.length;
}

function minutesOf(meal: TrendMeal) {
	const date = new Date(meal.eaten_at);
	return date.getHours() * 60 + date.getMinutes();
}

function mealsOfType(meals: TrendMeal[], type: MealType) {
	return meals.filter(
		(meal) =>
			normalizeEntryType(meal.entry_type) === "meal" && meal.meal_type === type,
	);
}

export function getTrends({
	meals,
	start,
	end,
	today,
	previousStart,
	previousEnd,
}: {
	/** Entradas de los dos periodos. */
	meals: TrendMeal[];
	start: Date;
	end: Date;
	today: Date;
	previousStart: Date;
	previousEnd: Date;
}): Trends {
	const inRange = (from: Date, to: Date) =>
		meals.filter((meal) =>
			isWithinInterval(new Date(meal.eaten_at), { start: from, end: to }),
		);
	const current = inRange(start, end);
	const previous = inRange(previousStart, previousEnd);

	const byDay = new Map<string, TrendMeal[]>();
	for (const meal of current) {
		const key = format(new Date(meal.eaten_at), "yyyy-MM-dd");
		byDay.set(key, [...(byDay.get(key) ?? []), meal]);
	}
	const days = eachDayOfInterval({ start, end }).map((date) => {
		const ofDay = byDay.get(format(date, "yyyy-MM-dd")) ?? [];
		return {
			date,
			hunger: average(ofDay.map((meal) => meal.hunger_before)),
			fullness: average(ofDay.map((meal) => meal.fullness_after)),
		};
	});

	const mealTimes: MealTimeTrend[] = [];
	for (const type of MEAL_TYPES) {
		const minutes = mealsOfType(current, type).map(minutesOf);
		const middle = median(minutes);
		if (middle === null) continue;
		const before = median(mealsOfType(previous, type).map(minutesOf));
		mealTimes.push({
			type,
			count: minutes.length,
			earliest: Math.min(...minutes),
			median: middle,
			latest: Math.max(...minutes),
			label: formatMinutes(middle) ?? "",
			shift: before === null ? null : middle - before,
		});
	}

	const tagCounts = new Map<string, number>();
	for (const meal of current) {
		for (const tag of normalizeTags(meal.tags)) {
			tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
		}
	}

	const lastDay = min([end, today]);
	return {
		days,
		daysLogged: [...byDay.values()].filter((ofDay) =>
			ofDay.some((meal) => normalizeEntryType(meal.entry_type) === "meal"),
		).length,
		elapsedDays: isAfter(start, lastDay)
			? 0
			: eachDayOfInterval({ start, end: lastDay }).length,
		hunger: average(current.map((meal) => meal.hunger_before)),
		fullness: average(current.map((meal) => meal.fullness_after)),
		moods: MOODS.map((mood) => ({
			mood,
			count: current.filter((meal) => meal.mood === mood).length,
		})).filter(({ count }) => count > 0),
		mealTimes,
		tags: [...tagCounts.entries()]
			.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
			.slice(0, 8)
			.map(([tag, count]) => ({ tag, count })),
	};
}
