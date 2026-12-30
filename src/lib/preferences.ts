import { useEffect, useRef, useState } from "react";
import {
	DEFAULT_LANGUAGE,
	getLanguage,
	isLanguage,
	type Language,
	languageFromUrl,
	setActiveLanguage,
} from "./i18n";
import { pb } from "./pocketbase";

export const THEME_PALETTES = [
	{ id: "default", swatch: "#f4b93f" },
	{ id: "forest", swatch: "#478455" },
	{ id: "sunset", swatch: "#d36b52" },
	{ id: "lavender", swatch: "#7469a8" },
	{ id: "ocean", swatch: "#3b6fb6" },
	{ id: "rose", swatch: "#c2577a" },
	{ id: "honey", swatch: "#b8862a" },
	{ id: "graphite", swatch: "#5b6270" },
] as const;

export type ThemePalette = (typeof THEME_PALETTES)[number]["id"];
export type ThemeMode = "system" | "light" | "dark";
export type ResolvedThemeMode = Exclude<ThemeMode, "system">;

export type ReminderMealType = "desayuno" | "comida" | "cena";

export interface MealReminderPreference {
	enabled: boolean;
	time: string;
	windowStart: string;
	windowEnd: string;
}

export interface ReminderPreferences {
	enabled: boolean;
	timeZone: string;
	meals: Record<ReminderMealType, MealReminderPreference>;
}

export interface UserPreferences {
	version: 1;
	appearance: {
		palette: ThemePalette;
		mode: ThemeMode;
	};
	diary: {
		showImages: boolean;
	};
	waterGoal: WaterGoalPreference;
	/** Cantidad del botón "añadir agua" de la pantalla de hoy, en ml. */
	quickWaterMl: number;
	reminders: ReminderPreferences;
	/** Avisar por push de los comentarios nuevos del nutricionista. */
	commentAlerts: boolean;
	language: Language;
}

type PreferenceSection = Exclude<keyof UserPreferences, "version">;

export interface WaterGoalPreference {
	enabled: boolean;
	/** Objetivo diario en mililitros. */
	ml: number;
}

export const WATER_GOAL_MIN_ML = 250;
export const WATER_GOAL_MAX_ML = 6000;
export const QUICK_WATER_MIN_ML = 50;
export const QUICK_WATER_MAX_ML = 2000;

interface PreferenceRecord {
	id: string;
	user: string;
	preferences: unknown;
}

export interface ThemePreference {
	palette: ThemePalette;
	mode: ThemeMode;
}

const DEFAULT_PREFERENCES: UserPreferences = {
	version: 1,
	appearance: { palette: "default", mode: "system" },
	diary: { showImages: true },
	waterGoal: { enabled: false, ml: 2000 },
	quickWaterMl: 250,
	commentAlerts: false,
	reminders: {
		enabled: false,
		timeZone: "Europe/Madrid",
		meals: {
			desayuno: {
				enabled: true,
				time: "09:30",
				windowStart: "07:00",
				windowEnd: "10:00",
			},
			comida: {
				enabled: true,
				time: "14:30",
				windowStart: "12:00",
				windowEnd: "15:00",
			},
			cena: {
				enabled: true,
				time: "22:00",
				windowStart: "20:00",
				windowEnd: "23:00",
			},
		},
	},
	language: DEFAULT_LANGUAGE,
};

const STORAGE_KEY = "bocado-preferences-v1";
const LEGACY_THEME_KEY = "bocado-theme";
const LEGACY_PALETTE_KEY = "bocado-theme-palette";
const LEGACY_MODE_KEY = "bocado-theme-mode";
const LEGACY_IMAGES_KEY = "bocado-show-images";
const PREFERENCE_EVENT = "bocado-preferences";
let localMutationGeneration = 0;

const THEME_COLORS: Record<ThemePalette, Record<ResolvedThemeMode, string>> = {
	default: { light: "#f8f9f8", dark: "#12201a" },
	forest: { light: "#dcebdc", dark: "#0d1710" },
	sunset: { light: "#f5ded0", dark: "#1c100d" },
	lavender: { light: "#e6e0f2", dark: "#13101d" },
	ocean: { light: "#dde7f4", dark: "#0b1220" },
	rose: { light: "#f6dde4", dark: "#1c0f14" },
	honey: { light: "#f5ead0", dark: "#1a150b" },
	graphite: { light: "#e4e6ea", dark: "#111317" },
};

function isPalette(value: unknown): value is ThemePalette {
	return (
		typeof value === "string" &&
		THEME_PALETTES.some((palette) => palette.id === value)
	);
}

function isMode(value: unknown): value is ThemeMode {
	return value === "system" || value === "light" || value === "dark";
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
	return value && typeof value === "object" && !Array.isArray(value)
		? (value as UnknownRecord)
		: {};
}

const TIME_PATTERN = /^\d{2}:\d{2}$/;

function timeOr(value: unknown, fallback: string) {
	return typeof value === "string" && TIME_PATTERN.test(value)
		? value
		: fallback;
}

function boolOr(value: unknown, fallback: boolean) {
	return typeof value === "boolean" ? value : fallback;
}

function mlOr(value: unknown, min: number, max: number, fallback: number) {
	return typeof value === "number" && Number.isFinite(value)
		? Math.round(Math.min(max, Math.max(min, value)))
		: fallback;
}

/** Normalises partial/old server documents and supplies defaults for new fields. */
export function normalizePreferences(value: unknown): UserPreferences {
	const candidate = asRecord(value);
	const appearance = asRecord(candidate.appearance);
	const diary = asRecord(candidate.diary);
	const waterGoal = asRecord(candidate.waterGoal);
	const reminders = asRecord(candidate.reminders);
	const reminderMeals = asRecord(reminders.meals);
	const normalizeReminder = (meal: ReminderMealType) => {
		const value = asRecord(reminderMeals[meal]);
		const fallback = DEFAULT_PREFERENCES.reminders.meals[meal];
		return {
			enabled: boolOr(value.enabled, fallback.enabled),
			time: timeOr(value.time, fallback.time),
			windowStart: timeOr(value.windowStart, fallback.windowStart),
			windowEnd: timeOr(value.windowEnd, fallback.windowEnd),
		};
	};
	const waterMl = mlOr(
		waterGoal.ml,
		WATER_GOAL_MIN_ML,
		WATER_GOAL_MAX_ML,
		DEFAULT_PREFERENCES.waterGoal.ml,
	);

	return {
		version: 1,
		appearance: {
			palette: isPalette(appearance.palette)
				? appearance.palette
				: DEFAULT_PREFERENCES.appearance.palette,
			mode: isMode(appearance.mode)
				? appearance.mode
				: DEFAULT_PREFERENCES.appearance.mode,
		},
		diary: {
			showImages: boolOr(
				diary.showImages,
				DEFAULT_PREFERENCES.diary.showImages,
			),
		},
		waterGoal: {
			enabled: boolOr(waterGoal.enabled, DEFAULT_PREFERENCES.waterGoal.enabled),
			ml: waterMl,
		},
		quickWaterMl: mlOr(
			candidate.quickWaterMl,
			QUICK_WATER_MIN_ML,
			QUICK_WATER_MAX_ML,
			DEFAULT_PREFERENCES.quickWaterMl,
		),
		commentAlerts: boolOr(
			candidate.commentAlerts,
			DEFAULT_PREFERENCES.commentAlerts,
		),
		reminders: {
			enabled: boolOr(reminders.enabled, false),
			timeZone:
				typeof reminders.timeZone === "string" && reminders.timeZone
					? reminders.timeZone
					: DEFAULT_PREFERENCES.reminders.timeZone,
			meals: {
				desayuno: normalizeReminder("desayuno"),
				comida: normalizeReminder("comida"),
				cena: normalizeReminder("cena"),
			},
		},
		language: isLanguage(candidate.language)
			? candidate.language
			: DEFAULT_PREFERENCES.language,
	};
}

function readLegacyPreferences(): UserPreferences {
	const savedPalette = localStorage.getItem(LEGACY_PALETTE_KEY);
	const savedMode = localStorage.getItem(LEGACY_MODE_KEY);
	const legacyTheme = localStorage.getItem(LEGACY_THEME_KEY);

	let appearance: ThemePreference;
	if (isPalette(savedPalette) && isMode(savedMode)) {
		appearance = { palette: savedPalette, mode: savedMode };
	} else if (legacyTheme === "dark") {
		appearance = { palette: "default", mode: "dark" };
	} else if (isPalette(legacyTheme) && legacyTheme !== "default") {
		appearance = { palette: legacyTheme, mode: "light" };
	} else {
		appearance = DEFAULT_PREFERENCES.appearance;
	}

	return {
		...DEFAULT_PREFERENCES,
		// The server already picked one from the browser (Accept-Language).
		language: getLanguage(),
		appearance,
		diary: {
			showImages: localStorage.getItem(LEGACY_IMAGES_KEY) !== "false",
		},
	};
}

export function readPreferences(): UserPreferences {
	const storageKey = preferenceStorageKey();
	const saved = localStorage.getItem(storageKey);
	if (saved) {
		try {
			return normalizePreferences(JSON.parse(saved));
		} catch {
			// Replace malformed local data with safe defaults below.
		}
	}

	const migrated = readLegacyPreferences();
	localStorage.setItem(storageKey, JSON.stringify(migrated));
	return migrated;
}

function preferenceStorageKey() {
	return `${STORAGE_KEY}:${pb.authStore.record?.id ?? "guest"}`;
}

function cachePreferences(preferences: UserPreferences) {
	localStorage.setItem(preferenceStorageKey(), JSON.stringify(preferences));
	applyTheme(preferences.appearance);
	setActiveLanguage(preferences.language);
	window.dispatchEvent(new Event(PREFERENCE_EVENT));
}

async function findPreferenceRecord() {
	const userId = pb.authStore.record?.id;
	if (!userId) return null;
	const records = await pb
		.collection("user_preferences")
		.getFullList<PreferenceRecord>({
			filter: pb.filter("user = {:userId}", { userId }),
		});
	return records[0] ?? null;
}

// Secciones cambiadas en este dispositivo que aún no están en la nube. Se
// guardan para que un cambio hecho sin conexión no se pierda al recargar, y
// para no pisar lo que se cambió en otro dispositivo.
function dirtyKey() {
	return `bocado-preferences-dirty:${pb.authStore.record?.id ?? "guest"}`;
}

function readDirty(): PreferenceSection[] {
	try {
		const parsed = JSON.parse(localStorage.getItem(dirtyKey()) ?? "[]");
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function writeDirty(sections: PreferenceSection[]) {
	if (sections.length === 0) localStorage.removeItem(dirtyKey());
	else localStorage.setItem(dirtyKey(), JSON.stringify([...new Set(sections)]));
}

/** Lo de la nube, con las secciones pendientes de este dispositivo encima. */
export function mergePreferences(
	remote: UserPreferences,
	local: UserPreferences,
	dirty: PreferenceSection[],
): UserPreferences {
	return {
		...remote,
		...Object.fromEntries(dirty.map((section) => [section, local[section]])),
	};
}

async function savePreferenceRecord(
	record: PreferenceRecord | null,
	preferences: UserPreferences,
) {
	const user = pb.authStore.record?.id;
	if (!user) return;
	if (record) {
		await pb.collection("user_preferences").update(record.id, { preferences });
		return;
	}
	try {
		await pb.collection("user_preferences").create({ user, preferences });
	} catch (error) {
		// Another tab may have created the unique user record meanwhile.
		const created = await findPreferenceRecord();
		if (!created) throw error;
		await pb.collection("user_preferences").update(created.id, { preferences });
	}
}

/** Junta nube y dispositivo, y sube lo pendiente. */
async function syncPreferences() {
	const userId = pb.authStore.record?.id;
	if (!userId) return;
	const record = await findPreferenceRecord();
	if (pb.authStore.record?.id !== userId) return;

	const dirty = readDirty();
	const local = readPreferences();
	const merged = record
		? mergePreferences(normalizePreferences(record.preferences), local, dirty)
		: local;
	if (JSON.stringify(merged) !== JSON.stringify(local))
		cachePreferences(merged);
	if (record && dirty.length === 0) return;

	const generation = localMutationGeneration;
	await savePreferenceRecord(record, merged);
	// Si mientras tanto hubo otro cambio, su propia subida limpiará la lista.
	if (
		generation === localMutationGeneration &&
		pb.authStore.record?.id === userId
	) {
		writeDirty([]);
	}
}

let syncQueue = Promise.resolve();

function queueSync() {
	syncQueue = syncQueue.then(syncPreferences).catch((error) => {
		console.error("Could not sync user preferences", error);
	});
	return syncQueue;
}

// Agrupa cambios seguidos (p. ej. al escribir una hora) en una sola subida.
let syncTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleSync() {
	clearTimeout(syncTimer);
	syncTimer = setTimeout(queueSync, 600);
}

function updatePreferences(
	update: (current: UserPreferences) => UserPreferences,
) {
	const current = readPreferences();
	const next = normalizePreferences(update(current));
	const changed = (Object.keys(next) as (keyof UserPreferences)[]).filter(
		(key): key is PreferenceSection =>
			key !== "version" &&
			JSON.stringify(next[key]) !== JSON.stringify(current[key]),
	);
	if (changed.length === 0) return;
	localMutationGeneration += 1;
	if (pb.authStore.record) writeDirty([...readDirty(), ...changed]);
	cachePreferences(next);
	if (pb.authStore.record) scheduleSync();
}

/**
 * Loads cloud preferences once per authenticated layout, and again when the
 * connection returns. On a user's first load, their existing local settings
 * become the initial cloud document.
 */
export function usePreferencesSync(onSynced?: () => void) {
	const onSyncedRef = useRef(onSynced);
	onSyncedRef.current = onSynced;

	useEffect(() => {
		let cancelled = false;
		const sync = () =>
			queueSync().then(() => {
				if (!cancelled) onSyncedRef.current?.();
			});
		void sync();
		window.addEventListener("online", sync);
		return () => {
			cancelled = true;
			window.removeEventListener("online", sync);
		};
	}, []);
}

/**
 * Applies the saved language (or the browser's, on first visit). A `?lang=`
 * link (the localized landing pages) wins for the page it opens.
 */
export function applySavedLanguage() {
	setActiveLanguage(languageFromUrl() ?? readPreferences().language);
}

export function setLanguage(language: Language) {
	updatePreferences((current) => ({ ...current, language }));
}

export function resolveThemeMode(mode: ThemeMode): ResolvedThemeMode {
	if (mode !== "system") return mode;
	if (typeof window === "undefined") return "light";
	return window.matchMedia?.("(prefers-color-scheme: dark)").matches
		? "dark"
		: "light";
}

export function readThemePreference(): ThemePreference {
	return readPreferences().appearance;
}

export function applyTheme({ palette, mode }: ThemePreference) {
	const resolvedMode = resolveThemeMode(mode);
	document.documentElement.classList.remove(
		"dark",
		...THEME_PALETTES.map((option) => `theme-${option.id}`),
	);
	if (palette !== "default") {
		document.documentElement.classList.add(`theme-${palette}`);
	}
	if (resolvedMode === "dark") document.documentElement.classList.add("dark");
	document.documentElement.style.colorScheme = resolvedMode;
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", THEME_COLORS[palette][resolvedMode]);
}

export function useTheme() {
	const [preference, setPreference] = useState<ThemePreference>({
		palette: "default",
		mode: "system",
	});

	useEffect(() => {
		const sync = () => {
			const saved = readThemePreference();
			setPreference(saved);
			applyTheme(saved);
		};
		sync();
		window.addEventListener(PREFERENCE_EVENT, sync);
		const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
		systemTheme.addEventListener("change", sync);
		return () => {
			window.removeEventListener(PREFERENCE_EVENT, sync);
			systemTheme.removeEventListener("change", sync);
		};
	}, []);

	function setAppearance(appearance: ThemePreference) {
		updatePreferences((current) => ({ ...current, appearance }));
	}

	return {
		...preference,
		resolvedMode: resolveThemeMode(preference.mode),
		setPalette: (palette: ThemePalette) =>
			setAppearance({ ...preference, palette }),
		setMode: (mode: ThemeMode) => setAppearance({ ...preference, mode }),
	};
}

export function useImagePreference() {
	const [showImages, setShowImagesState] = useState(true);

	useEffect(() => {
		const sync = () => setShowImagesState(readPreferences().diary.showImages);
		sync();
		window.addEventListener(PREFERENCE_EVENT, sync);
		return () => window.removeEventListener(PREFERENCE_EVENT, sync);
	}, []);

	function setShowImages(showImages: boolean) {
		updatePreferences((current) => ({
			...current,
			diary: { ...current.diary, showImages },
		}));
	}

	return { showImages, setShowImages };
}

export function useWaterGoalPreference() {
	const [waterGoal, setWaterGoalState] = useState<WaterGoalPreference>(
		DEFAULT_PREFERENCES.waterGoal,
	);

	useEffect(() => {
		const sync = () => setWaterGoalState(readPreferences().waterGoal);
		sync();
		window.addEventListener(PREFERENCE_EVENT, sync);
		return () => window.removeEventListener(PREFERENCE_EVENT, sync);
	}, []);

	function setWaterGoal(next: WaterGoalPreference) {
		updatePreferences((current) => ({ ...current, waterGoal: next }));
	}

	return { waterGoal, setWaterGoal };
}

export function useReminderPreferences() {
	const [reminders, setRemindersState] = useState<ReminderPreferences>(
		DEFAULT_PREFERENCES.reminders,
	);

	useEffect(() => {
		const sync = () => setRemindersState(readPreferences().reminders);
		sync();
		window.addEventListener(PREFERENCE_EVENT, sync);
		return () => window.removeEventListener(PREFERENCE_EVENT, sync);
	}, []);

	function setReminders(next: ReminderPreferences) {
		updatePreferences((current) => ({ ...current, reminders: next }));
	}

	return { reminders, setReminders };
}

/** Una preferencia suelta, sincronizada entre pestañas y componentes. */
function usePreference<K extends "quickWaterMl" | "commentAlerts">(key: K) {
	const [value, setValue] = useState<UserPreferences[K]>(
		DEFAULT_PREFERENCES[key],
	);
	useEffect(() => {
		const sync = () => setValue(readPreferences()[key]);
		sync();
		window.addEventListener(PREFERENCE_EVENT, sync);
		return () => window.removeEventListener(PREFERENCE_EVENT, sync);
	}, [key]);

	const update = (next: UserPreferences[K]) =>
		updatePreferences((current) => ({ ...current, [key]: next }));
	return [value, update] as const;
}

export const useQuickWater = () => usePreference("quickWaterMl");
export const useCommentAlerts = () => usePreference("commentAlerts");

/** Los recordatorios siguen la zona horaria del último dispositivo usado. */
export function updateReminderTimeZone() {
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const { reminders } = readPreferences();
	if (!reminders.enabled || !timeZone || reminders.timeZone === timeZone)
		return;
	updatePreferences((current) => ({
		...current,
		reminders: { ...current.reminders, timeZone },
	}));
}
