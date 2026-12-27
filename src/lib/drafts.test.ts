import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearDrafts,
	draftKey,
	hasDraftContent,
	readDraft,
	saveDraft,
} from "./drafts";
import { EMPTY_MEAL_CONTEXT, type MealForm } from "./types";

const initial: MealForm = {
	entry_type: "meal",
	description: "",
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

describe("borradores", () => {
	beforeEach(() => {
		localStorage.clear();
		vi.useRealTimers();
	});

	it("cambiar solo la hora o el tipo no crea borrador", () => {
		expect(
			hasDraftContent(
				{ ...initial, eaten_at: "x", meal_type: "cena" },
				initial,
			),
		).toBe(false);
		expect(hasDraftContent({ ...initial, tags: ["casa"] }, initial)).toBe(true);
	});

	it("recupera el texto sin las fotos", () => {
		const key = draftKey("u");
		saveDraft(key, {
			...initial,
			description: "Lentejas",
			photos: [{ url: "https://a.ufs.sh/f/k", key: "k" }],
		});
		const draft = readDraft(key);
		expect(draft?.description).toBe("Lentejas");
		expect(draft).not.toHaveProperty("photos");
	});

	it("descarta los de otra versión de la entrada y los antiguos", () => {
		const key = draftKey("u", "m1");
		saveDraft(key, initial, "v1");
		expect(readDraft(key, "v2")).toBeNull();
		vi.useFakeTimers();
		saveDraft(key, initial, "v1");
		vi.advanceTimersByTime(49 * 60 * 60 * 1000);
		expect(readDraft(key, "v1")).toBeNull();
	});

	it("borra solo los de ese usuario", () => {
		saveDraft(draftKey("a"), initial);
		saveDraft(draftKey("b"), initial);
		clearDrafts("a");
		expect(readDraft(draftKey("a"))).toBeNull();
		expect(readDraft(draftKey("b"))).not.toBeNull();
	});
});
