import { beforeEach, describe, expect, it, vi } from "vitest";
import { enqueueMeal, flushQueue, queuedMeals } from "./offline-queue";
import { EMPTY_MEAL_CONTEXT, type MealForm } from "./types";

const meal: MealForm = {
	entry_type: "meal",
	description: "Lentejas",
	meal_type: "comida",
	water_ml: 250,
	finished: true,
	unfinished_note: "",
	eaten_at: "2026-12-14T13:00",
	photo_url: "",
	photo_key: "",
	photos: [],
	...EMPTY_MEAL_CONTEXT,
};

describe("offline queue", () => {
	beforeEach(() => localStorage.clear());

	it("keeps entries per user and sends them in order", async () => {
		enqueueMeal("a", meal);
		enqueueMeal("a", { ...meal, description: "Manzana" });
		enqueueMeal("b", meal);
		const send = vi.fn().mockResolvedValue(undefined);

		expect(await flushQueue("a", send)).toBe(2);
		expect(send.mock.calls.map(([data]) => data.description)).toEqual([
			"Lentejas",
			"Manzana",
		]);
		expect(queuedMeals("a")).toHaveLength(0);
		expect(queuedMeals("b")).toHaveLength(1);
	});

	it("stops on network errors and drops rejected entries", async () => {
		enqueueMeal("a", meal);
		await flushQueue("a", vi.fn().mockRejectedValue({ status: 0 }));
		expect(queuedMeals("a")).toHaveLength(1);

		await flushQueue("a", vi.fn().mockRejectedValue({ status: 400 }));
		expect(queuedMeals("a")).toHaveLength(0);
	});
});
