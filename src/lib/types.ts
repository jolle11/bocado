import { z } from "zod";
import { getMessages } from "./i18n";

export const MEAL_TYPES = [
	"desayuno",
	"almuerzo",
	"comida",
	"merienda",
	"cena",
	"snack",
] as const;

export type MealType = (typeof MEAL_TYPES)[number];

export const ENTRY_TYPES = ["meal", "water", "extra"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export function normalizeEntryType(value: unknown): EntryType {
	return value === "water" || value === "extra" ? value : "meal";
}

export const MOODS = [
	"genial",
	"bien",
	"normal",
	"cansado",
	"estresado",
	"triste",
	"ansioso",
] as const;
export type Mood = (typeof MOODS)[number];

export const MAX_TAGS = 10;

/** Normaliza etiquetas: minúsculas, sin "#", sin duplicados ni vacías. */
export function normalizeTags(tags: unknown): string[] {
	if (!Array.isArray(tags)) return [];
	const seen = new Set<string>();
	for (const tag of tags) {
		if (typeof tag !== "string") continue;
		const clean = tag.trim().replace(/^#+/, "").toLowerCase().slice(0, 30);
		if (clean) seen.add(clean);
	}
	return [...seen].slice(0, MAX_TAGS);
}

export const mealFormSchema = z
	.object({
		entry_type: z.enum(ENTRY_TYPES),
		description: z
			.string()
			.max(2000, { error: () => getMessages().validation.maxChars(2000) }),
		meal_type: z.enum(MEAL_TYPES),
		water_ml: z.number().int().min(0).max(10000),
		finished: z.boolean(),
		unfinished_note: z
			.string()
			.max(500, { error: () => getMessages().validation.maxChars(500) }),
		eaten_at: z
			.string()
			.min(1, { error: () => getMessages().validation.missingTime }),
		photo_url: z.string(),
		photo_key: z.string(),
		photos: z
			.array(
				z.object({
					url: z.string().url(),
					key: z.string(),
					thumb_url: z.string().url().optional(),
					thumb_key: z.string().optional(),
				}),
			)
			.max(5, { error: () => getMessages().validation.maxPhotos(5) }),
		hunger_before: z.number().int().min(0).max(5),
		fullness_after: z.number().int().min(0).max(5),
		mood: z.enum([...MOODS, ""]),
		place: z
			.string()
			.max(100, { error: () => getMessages().validation.maxChars(100) }),
		company: z
			.string()
			.max(100, { error: () => getMessages().validation.maxChars(100) }),
		tags: z.array(z.string().max(30)).max(MAX_TAGS, {
			error: () => getMessages().validation.maxTags(MAX_TAGS),
		}),
	})
	.superRefine((value, context) => {
		const t = getMessages().validation;
		if (value.entry_type !== "water" && !value.description.trim()) {
			context.addIssue({
				code: "custom",
				path: ["description"],
				message: value.entry_type === "meal" ? t.describeMeal : t.describeEntry,
			});
		}
		if (value.entry_type === "water" && value.water_ml < 1) {
			context.addIssue({
				code: "custom",
				path: ["water_ml"],
				message: t.waterAmount,
			});
		}
	});

export type MealForm = z.infer<typeof mealFormSchema>;

// `type` y no `interface`: UploadThing exige que sea serializable a JSON.
export type MealPhoto = {
	url: string;
	key: string;
	/** Miniatura para las tarjetas; las fotos antiguas no tienen. */
	thumb_url?: string;
	thumb_key?: string;
};

/** Todas las fotos de una entrada, incluidas las del formato antiguo. */
export function mealPhotos(
	meal: Pick<Meal, "photo_url" | "photo_key" | "photos">,
): MealPhoto[] {
	if (meal.photos?.length) return meal.photos;
	return meal.photo_url ? [{ url: meal.photo_url, key: meal.photo_key }] : [];
}

/** Ficheros de UploadThing de una entrada: fotos y miniaturas. */
export function photoKeys(meal: {
	photo_key?: string;
	photos?: MealPhoto[] | null;
}) {
	const keys = [
		meal.photo_key,
		...(meal.photos ?? []).flatMap((photo) => [photo.key, photo.thumb_key]),
	];
	return [...new Set(keys.filter((key): key is string => Boolean(key)))];
}

export interface Meal {
	id: string;
	user: string;
	description: string;
	photo_url: string;
	photo_key: string;
	photos?: MealPhoto[];
	entry_type?: EntryType | "";
	meal_type: MealType;
	water_ml?: number;
	unfinished?: boolean;
	unfinished_note?: string;
	hunger_before?: number;
	fullness_after?: number;
	mood?: Mood | "";
	place?: string;
	company?: string;
	tags?: string[] | null;
	eaten_at: string;
	created: string;
	updated: string;
}

export interface ShareLink {
	id: string;
	user: string;
	token: string;
	active: boolean;
	expires_at?: string;
	visible_from?: string;
	visible_until?: string;
	created: string;
}

export interface MealTemplate {
	id: string;
	user: string;
	name: string;
	entry_type: EntryType | "";
	meal_type: MealType | "";
	description: string;
	water_ml: number;
	use_count?: number;
	last_used_at?: string;
	created: string;
	updated: string;
}

export interface ShareComment {
	id: string;
	user: string;
	share_link: string;
	/** Id de la comida comentada, o vacío si es un comentario del día. */
	meal: string;
	/** Día comentado (yyyy-MM-dd). */
	day: string;
	author_name: string;
	body: string;
	read: boolean;
	created: string;
	/** Respuesta del dueño del diario a un comentario. */
	from_owner?: boolean;
	/** Id del comentario al que responde. */
	parent?: string;
}

/** Diario de un paciente guardado en el panel del nutricionista. */
export interface Patient {
	id: string;
	user: string;
	token: string;
	alias: string;
	last_seen_at?: string;
	created: string;
}

/** Valores vacíos de los campos de contexto, para formularios nuevos. */
export const EMPTY_MEAL_CONTEXT = {
	hunger_before: 0,
	fullness_after: 0,
	mood: "" as const,
	place: "",
	company: "",
	tags: [] as string[],
};

export type MealTemplateInput = Pick<
	MealTemplate,
	"name" | "entry_type" | "meal_type" | "description" | "water_ml"
>;

/** Nombre corto por defecto para un favorito a partir de su descripción. */
export function templateNameFrom(description: string, fallback: string) {
	const firstLine = description.trim().split("\n")[0] ?? "";
	const name = firstLine.length > 40 ? `${firstLine.slice(0, 39)}…` : firstLine;
	return name || fallback;
}
