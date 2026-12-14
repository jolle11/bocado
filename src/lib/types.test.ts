import { describe, expect, it } from "vitest";
import {
	EMPTY_MEAL_CONTEXT,
	mealFormSchema,
	normalizeTags,
	templateNameFrom,
} from "./types";

const baseEntry = {
	entry_type: "meal" as const,
	description: "Lentejas",
	meal_type: "comida" as const,
	water_ml: 250,
	finished: true,
	unfinished_note: "",
	eaten_at: "2026-07-27T13:00",
	photo_url: "",
	photo_key: "",
	photos: [],
	...EMPTY_MEAL_CONTEXT,
};

describe("mealFormSchema", () => {
	it("accepts water without a description", () => {
		const result = mealFormSchema.safeParse({
			...baseEntry,
			entry_type: "water",
			description: "",
			water_ml: 500,
		});

		expect(result.success).toBe(true);
	});

	it("requires text for an extra", () => {
		const result = mealFormSchema.safeParse({
			...baseEntry,
			entry_type: "extra",
			description: " ",
		});

		expect(result.success).toBe(false);
	});

	it("rejects water without an amount", () => {
		const result = mealFormSchema.safeParse({
			...baseEntry,
			entry_type: "water",
			description: "",
			water_ml: 0,
		});

		expect(result.success).toBe(false);
	});
});

describe("templateNameFrom", () => {
	it("usa la primera línea y la recorta", () => {
		expect(templateNameFrom("Tostada con tomate\ny café", "x")).toBe(
			"Tostada con tomate",
		);
		expect(templateNameFrom("a".repeat(60), "x")).toHaveLength(40);
		expect(templateNameFrom("   ", "Favorito")).toBe("Favorito");
	});
});

describe("normalizeTags", () => {
	it("lowercases, strips # and removes duplicates and empties", () => {
		expect(normalizeTags(["#Casa", "casa", " ", "Post-Entreno", 3])).toEqual([
			"casa",
			"post-entreno",
		]);
	});

	it("returns an empty list for non-arrays", () => {
		expect(normalizeTags(null)).toEqual([]);
	});
});

describe("mealFormSchema context", () => {
	it("rejects hunger out of range", () => {
		const result = mealFormSchema.safeParse({
			...baseEntry,
			hunger_before: 6,
		});
		expect(result.success).toBe(false);
	});
});
