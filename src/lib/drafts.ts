import { type MealForm, normalizeTags } from "./types";

/** Texto a medio escribir de una entrada. Las fotos no se guardan. */
interface StoredDraft {
	savedAt: number;
	/** `updated` de la entrada que se editaba: si cambió, el borrador no vale. */
	version: string;
	values: Omit<MealForm, "photos" | "photo_url" | "photo_key">;
}

const PREFIX = "bocado:draft-v1";
const MAX_AGE_MS = 48 * 60 * 60 * 1000;

export function draftKey(userId: string, mealId = "new") {
	return `${PREFIX}:${userId}:${mealId}`;
}

const CONTENT_FIELDS = [
	"description",
	"water_ml",
	"finished",
	"unfinished_note",
	"hunger_before",
	"fullness_after",
	"mood",
	"place",
	"company",
] as const;

/** Si hay algo escrito que se perdería (hora y tipos no cuentan). */
export function hasDraftContent(values: MealForm, initial: MealForm) {
	return (
		CONTENT_FIELDS.some((field) => values[field] !== initial[field]) ||
		normalizeTags(values.tags).join() !== normalizeTags(initial.tags).join()
	);
}

export function saveDraft(key: string, values: MealForm, version = "") {
	const { photos: _p, photo_url: _u, photo_key: _k, ...rest } = values;
	const draft: StoredDraft = { savedAt: Date.now(), version, values: rest };
	try {
		localStorage.setItem(key, JSON.stringify(draft));
	} catch {
		// Sin espacio: el formulario sigue funcionando, solo que sin borrador.
	}
}

export function readDraft(key: string, version = "") {
	try {
		const draft = JSON.parse(
			localStorage.getItem(key) ?? "null",
		) as StoredDraft | null;
		if (!draft) return null;
		if (draft.version !== version || Date.now() - draft.savedAt > MAX_AGE_MS) {
			localStorage.removeItem(key);
			return null;
		}
		return draft.values;
	} catch {
		return null;
	}
}

export function removeDraft(key: string) {
	try {
		localStorage.removeItem(key);
	} catch {}
}

export function clearDrafts(userId: string) {
	try {
		for (const key of Object.keys(localStorage)) {
			if (key.startsWith(`${PREFIX}:${userId}:`)) localStorage.removeItem(key);
		}
	} catch {}
}
