import type { Locale } from "date-fns";
import { ca, de, enGB, es, eu, fr, gl, it, nl, pt } from "date-fns/locale";
import { useSyncExternalStore } from "react";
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

/** Picks the first supported language from the browser, or Spanish. */
export function detectBrowserLanguage(): Language {
	if (typeof navigator === "undefined") return DEFAULT_LANGUAGE;
	const candidates = navigator.languages?.length
		? navigator.languages
		: [navigator.language];
	for (const candidate of candidates) {
		const base = candidate?.toLowerCase().split("-")[0];
		if (isLanguage(base)) return base;
	}
	return DEFAULT_LANGUAGE;
}

// The active language lives in a tiny store so non-React code (toasts, form
// validation) can read it too. preferences.ts keeps it in sync.
let current: Language = DEFAULT_LANGUAGE;
const listeners = new Set<() => void>();

export function setActiveLanguage(language: Language) {
	if (language === current) return;
	current = language;
	if (typeof document !== "undefined") {
		document.documentElement.lang = language;
	}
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

export function useLanguage(): Language {
	return useSyncExternalStore(
		subscribe,
		() => current,
		() => DEFAULT_LANGUAGE,
	);
}

/** Translated messages for the active language. */
export function useT(): Messages {
	return MESSAGES[useLanguage()];
}

/** date-fns locale for the active language. */
export function useDateLocale(): Locale {
	return DATE_LOCALES[useLanguage()];
}
