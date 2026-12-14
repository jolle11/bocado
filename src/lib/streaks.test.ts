import { describe, expect, it } from "vitest";
import { getStreaks } from "./streaks";
import type { Meal } from "./types";

function entry(day: number, type: "meal" | "water" = "meal", ml = 0): Meal {
	return {
		id: `${type}-${day}-${ml}`,
		user: "u",
		description: "x",
		photo_url: "",
		photo_key: "",
		entry_type: type,
		meal_type: "comida",
		water_ml: ml,
		eaten_at: new Date(2026, 11, day, 13).toISOString(),
		created: "",
		updated: "",
	};
}

const today = new Date(2026, 11, 14);
const from = new Date(2026, 11, 1);

describe("getStreaks", () => {
	it("counts consecutive logged days up to today", () => {
		const meals = [12, 13, 14].map((d) => entry(d));
		expect(getStreaks({ meals, today, from }).logging).toBe(3);
	});

	it("keeps the streak alive when today has nothing yet", () => {
		const meals = [11, 12, 13].map((d) => entry(d));
		expect(getStreaks({ meals, today, from }).logging).toBe(3);
	});

	it("breaks on a missing day and tracks the best run", () => {
		const meals = [1, 2, 3, 4, 6, 13, 14].map((d) => entry(d));
		const streaks = getStreaks({ meals, today, from });
		expect(streaks.logging).toBe(2);
		expect(streaks.bestLogging).toBe(4);
	});

	it("tracks water goal streaks only with a goal", () => {
		const meals = [
			entry(13, "water", 1000),
			entry(13, "water", 1000),
			entry(14, "water", 2000),
			entry(12, "water", 500),
		];
		expect(getStreaks({ meals, today, from }).water).toBeNull();
		const streaks = getStreaks({ meals, today, from, waterGoalMl: 2000 });
		expect(streaks.water).toBe(2);
		expect(streaks.bestWater).toBe(2);
	});
});
