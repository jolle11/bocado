import type { Locale } from "date-fns";
import {
	createContext,
	createElement,
	type ReactNode,
	useContext,
	useSyncExternalStore,
} from "react";
import type { Messages } from "./messages/es";

export type { Messages };

export const LANGUAGES = [
	{ code: "es", label: "Español" },
	{ code: "en", label: "English" },
	{ code: "fr", label: "Français" },
	{ code: "de", label: "Deutsch" },
	{ code: "pt", label: "Português" },
	{ code: "nl", label: "Nederlands" },
	{ code: "it", label: "Italiano" },
	{ code: "ca", label: "Català" },
	{ code: "gl", label: "Galego" },
	{ code: "eu", label: "Euskara" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: Language = "es";

interface LanguageBundle {
	messages: Messages;
	locale: Locale;
}

// Cada idioma va en su propio chunk: el navegador solo baja el que usa.
const LOADERS: Record<Language, () => Promise<LanguageBundle>> = {
	es: () =>
		bundle(
			import("./messages/es").then((m) => m.es),
			import("date-fns/locale/es").then((m) => m.es),
		),
	en: () =>
		bundle(
			import("./messages/en").then((m) => m.en),
			import("date-fns/locale/en-GB").then((m) => m.enGB),
		),
	fr: () =>
		bundle(
			import("./messages/fr").then((m) => m.fr),
			import("date-fns/locale/fr").then((m) => m.fr),
		),
	de: () =>
		bundle(
			import("./messages/de").then((m) => m.de),
			import("date-fns/locale/de").then((m) => m.de),
		),
	pt: () =>
		bundle(
			import("./messages/pt").then((m) => m.pt),
			import("date-fns/locale/pt").then((m) => m.pt),
		),
	nl: () =>
		bundle(
			import("./messages/nl").then((m) => m.nl),
			import("date-fns/locale/nl").then((m) => m.nl),
		),
	it: () =>
		bundle(
			import("./messages/it").then((m) => m.it),
			import("date-fns/locale/it").then((m) => m.it),
		),
	ca: () =>
		bundle(
			import("./messages/ca").then((m) => m.ca),
			import("date-fns/locale/ca").then((m) => m.ca),
		),
	gl: () =>
		bundle(
			import("./messages/gl").then((m) => m.gl),
			import("date-fns/locale/gl").then((m) => m.gl),
		),
	eu: () =>
		bundle(
			import("./messages/eu").then((m) => m.eu),
			import("date-fns/locale/eu").then((m) => m.eu),
		),
};

async function bundle(
	messages: Promise<Messages>,
	locale: Promise<Locale>,
): Promise<LanguageBundle> {
	return { messages: await messages, locale: await locale };
}

const loaded = new Map<Language, LanguageBundle>();

export async function loadLanguage(language: Language) {
	if (!loaded.has(language)) loaded.set(language, await LOADERS[language]());
}

export async function loadAllLanguages() {
	await Promise.all(LANGUAGES.map(({ code }) => loadLanguage(code)));
}

// El servidor pinta en cualquier idioma, así que los necesita todos. En el
// bundle del navegador esta rama desaparece.
if (import.meta.env.SSR) await loadAllLanguages();

function bundleFor(language: Language): LanguageBundle {
	const found =
		loaded.get(language) ?? loaded.get(current) ?? [...loaded.values()][0];
	if (!found) throw new Error(`Language not loaded: ${language}`);
	return found;
}

export function isLanguage(value: unknown): value is Language {
	return (
		typeof value === "string" && LANGUAGES.some((lang) => lang.code === value)
	);
}

/** First supported language in a list of BCP 47 tags, if any. */
function firstSupported(
	candidates: readonly (string | undefined)[],
): Language | null {
	for (const candidate of candidates) {
		const base = candidate?.trim().toLowerCase().split(/[-_;]/)[0];
		if (isLanguage(base)) return base;
	}
	return null;
}

/** Parses an Accept-Language header, honouring q-values. */
export function parseAcceptLanguage(
	header: string | undefined,
): Language | null {
	if (!header) return null;
	const ranked = header
		.split(",")
		.map((part, index) => {
			const [tag, ...params] = part.trim().split(";");
			const q = params
				.map((param) => param.trim())
				.find((param) => param.startsWith("q="));
			const weight = q ? Number(q.slice(2)) : 1;
			return { tag, weight: Number.isFinite(weight) ? weight : 0, index };
		})
		.filter((entry) => entry.weight > 0)
		.sort((a, b) => b.weight - a.weight || a.index - b.index);
	return firstSupported(ranked.map((entry) => entry.tag));
}

export const LANGUAGE_COOKIE = "bocado-lang";
export const LANGUAGE_QUERY_PARAM = "lang";

/**
 * Language for a request: an explicit `?lang=` wins, then the cookie the app
 * writes whenever the language changes, then the browser's Accept-Language.
 */
export function resolveRequestLanguage({
	query,
	cookie,
	acceptLanguage,
}: {
	query?: string | null;
	cookie?: string | null;
	acceptLanguage?: string | null;
}): Language {
	if (isLanguage(query)) return query;
	if (isLanguage(cookie)) return cookie;
	return parseAcceptLanguage(acceptLanguage ?? undefined) ?? DEFAULT_LANGUAGE;
}

/** `?lang=` of the current page, in the browser. */
export function languageFromUrl(): Language | null {
	if (typeof window === "undefined") return null;
	const value = new URLSearchParams(window.location.search).get(
		LANGUAGE_QUERY_PARAM,
	);
	return isLanguage(value) ? value : null;
}

// The active language lives in a tiny store so non-React code (toasts, form
// validation) can read it too. preferences.ts keeps it in sync.
let current: Language = DEFAULT_LANGUAGE;
let wanted: Language = DEFAULT_LANGUAGE;
const listeners = new Set<() => void>();

let primed = false;

function writeLanguageCookie(language: Language) {
	// biome-ignore lint/suspicious/noDocumentCookie: a plain cookie is enough here
	document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Seeds the browser store with the language the server rendered, before the
 * first render, so hydration doesn't flash another language.
 */
export function primeLanguage(language: Language) {
	if (primed || typeof window === "undefined") return;
	primed = true;
	current = language;
}

export function setActiveLanguage(language: Language) {
	wanted = language;
	if (typeof document !== "undefined") writeLanguageCookie(language);
	if (loaded.has(language)) {
		activate(language);
		return;
	}
	loadLanguage(language).then(
		// Si mientras tanto se eligió otro idioma, manda el último.
		() => wanted === language && activate(language),
		(error) => console.error("Could not load language", language, error),
	);
}

function activate(language: Language) {
	if (typeof document !== "undefined") {
		document.documentElement.lang = language;
	}
	if (language === current) return;
	current = language;
	for (const listener of listeners) listener();
}

export function getLanguage(): Language {
	return current;
}

/** Messages for the active language, for use outside React components. */
export function getMessages(): Messages {
	return bundleFor(current).messages;
}

export function getDateLocale(): Locale {
	return bundleFor(current).locale;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

// The server can't use the module-level store (it's shared between requests),
// so the root route passes the request's language down through context.
const RequestLanguageContext = createContext<Language>(DEFAULT_LANGUAGE);

export function LanguageProvider({
	language,
	children,
}: {
	language: Language;
	children: ReactNode;
}) {
	return createElement(
		RequestLanguageContext.Provider,
		{ value: language },
		children,
	);
}

export function useLanguage(): Language {
	const requestLanguage = useContext(RequestLanguageContext);
	return useSyncExternalStore(
		subscribe,
		() => current,
		() => requestLanguage,
	);
}

export function messagesFor(language: Language): Messages {
	return bundleFor(language).messages;
}

/** Translated messages for the active language. */
export function useT(): Messages {
	return bundleFor(useLanguage()).messages;
}

/** date-fns locale for the active language. */
export function useDateLocale(): Locale {
	return bundleFor(useLanguage()).locale;
}
