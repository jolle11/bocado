import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	enqueueMeal,
	flushQueue,
	newRecordId,
	queuedMeals,
	retryFailedMeals,
} from "./offline-queue";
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

	it("keeps the entry on network, session and rate-limit errors", async () => {
		enqueueMeal("a", meal);
		for (const status of [0, 401, 403, 429, 500]) {
			await flushQueue("a", vi.fn().mockRejectedValue({ status }));
			expect(queuedMeals("a")).toHaveLength(1);
			expect(queuedMeals("a")[0].failed).toBeFalsy();
		}
	});

	it("sets rejected entries aside without losing them", async () => {
		enqueueMeal("a", meal);
		enqueueMeal("a", { ...meal, description: "Manzana" });
		const send = vi
			.fn()
			.mockRejectedValueOnce({ status: 400 })
			.mockResolvedValue(undefined);
		expect(await flushQueue("a", send)).toBe(1);
		expect(queuedMeals("a")).toHaveLength(1);
		expect(await flushQueue("a", send)).toBe(0);
		retryFailedMeals("a");
		expect(await flushQueue("a", send)).toBe(1);
	});

	it("treats an already stored id as sent", async () => {
		enqueueMeal("a", meal);
		const error = {
			status: 400,
			response: { data: { id: { code: "validation_not_unique" } } },
		};
		expect(await flushQueue("a", vi.fn().mockRejectedValue(error))).toBe(1);
		expect(queuedMeals("a")).toHaveLength(0);
	});

	it("generates valid PocketBase ids", () => {
		expect(newRecordId()).toMatch(/^[a-z0-9]{15}$/);
	});

	it("does not pretend to save when storage is full", () => {
		const setItem = vi
			.spyOn(Storage.prototype, "setItem")
			.mockImplementation(() => {
				throw new Error("QuotaExceededError");
			});
		expect(() => enqueueMeal("a", meal)).toThrow();
		setItem.mockRestore();
	});
});
