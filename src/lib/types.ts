import { z } from "zod";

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

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
	meal: "Comida",
	water: "Agua",
	extra: "Extra",
};

export function normalizeEntryType(value: unknown): EntryType {
	return value === "water" || value === "extra" ? value : "meal";
}

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
	desayuno: "Desayuno",
	almuerzo: "Almuerzo",
	comida: "Comida",
	merienda: "Merienda",
	cena: "Cena",
	snack: "Snack",
};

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

export const MOOD_LABELS: Record<Mood, string> = {
	genial: "😄 Genial",
	bien: "🙂 Bien",
	normal: "😐 Normal",
	cansado: "😴 Cansado/a",
	estresado: "😣 Estresado/a",
	triste: "😔 Triste",
	ansioso: "😰 Ansioso/a",
};

/** Escala 1–5 de hambre/saciedad; 0 significa "sin indicar". */
export const HUNGER_LABELS = [
	"",
	"Nada",
	"Poca",
	"Normal",
	"Bastante",
	"Mucha",
] as const;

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
		description: z.string().max(2000, "Máximo 2000 caracteres"),
		meal_type: z.enum(MEAL_TYPES),
		water_ml: z.number().int().min(0).max(10000),
		finished: z.boolean(),
		unfinished_note: z.string().max(500, "Máximo 500 caracteres"),
		eaten_at: z.string().min(1, "Falta la hora"),
		photo_url: z.string(),
		photo_key: z.string(),
		photos: z
			.array(z.object({ url: z.string().url(), key: z.string() }))
			.max(5, "Máximo 5 fotos"),
		hunger_before: z.number().int().min(0).max(5),
		fullness_after: z.number().int().min(0).max(5),
		mood: z.enum([...MOODS, ""]),
		place: z.string().max(100, "Máximo 100 caracteres"),
		company: z.string().max(100, "Máximo 100 caracteres"),
		tags: z.array(z.string().max(30)).max(MAX_TAGS, "Máximo 10 etiquetas"),
	})
	.superRefine((value, context) => {
		if (value.entry_type !== "water" && !value.description.trim()) {
			context.addIssue({
				code: "custom",
				path: ["description"],
				message:
					value.entry_type === "meal"
						? "Cuenta qué has comido"
						: "Escribe qué quieres anotar",
			});
		}
		if (value.entry_type === "water" && value.water_ml < 1) {
			context.addIssue({
				code: "custom",
				path: ["water_ml"],
				message: "Indica una cantidad de agua",
			});
		}
	});

export type MealForm = z.infer<typeof mealFormSchema>;

export interface MealPhoto {
	url: string;
	key: string;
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
