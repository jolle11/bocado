import type { Locale } from "date-fns";
import { ca, de, enGB, es, eu, fr, gl, it, nl, pt } from "date-fns/locale";
import {
	createContext,
	createElement,
	type ReactNode,
	useContext,
	useSyncExternalStore,
} from "react";
import { ca as caMessages } from "./messages/ca";
import { de as deMessages } from "./messages/de";
import { en as enMessages } from "./messages/en";
import { es as esMessages, type Messages } from "./messages/es";
import { eu as euMessages } from "./messages/eu";
import { fr as frMessages } from "./messages/fr";
import { gl as glMessages } from "./messages/gl";
import { it as itMessages } from "./messages/it";
import { nl as nlMessages } from "./messages/nl";
import { pt as ptMessages } from "./messages/pt";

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

const MESSAGES: Record<Language, Messages> = {
	es: esMessages,
	en: enMessages,
	fr: frMessages,
	de: deMessages,
	pt: ptMessages,
	nl: nlMessages,
	it: itMessages,
	ca: caMessages,
	gl: glMessages,
	eu: euMessages,
};

const DATE_LOCALES: Record<Language, Locale> = {
	es,
	en: enGB,
	fr,
	de,
	pt,
	nl,
	it,
	ca,
	gl,
	eu,
};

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
	if (typeof document !== "undefined") {
		document.documentElement.lang = language;
		writeLanguageCookie(language);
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
	return MESSAGES[current];
}

export function getDateLocale(): Locale {
	return DATE_LOCALES[current];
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
	return MESSAGES[language];
}

/** Translated messages for the active language. */
export function useT(): Messages {
	return MESSAGES[useLanguage()];
}

/** date-fns locale for the active language. */
export function useDateLocale(): Locale {
	return DATE_LOCALES[useLanguage()];
}
