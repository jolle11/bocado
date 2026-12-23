export const SITE_URL = (
	import.meta.env.VITE_SITE_URL ?? "https://bocado.up.railway.app"
).replace(/\/$/, "");
export const SITE_NAME = "Bocado";
// Bump the version when the image changes: social networks cache it by URL.
export const OG_IMAGE = `${SITE_URL}/og-image.png?v=2`;

import {
	DEFAULT_LANGUAGE,
	isLanguage,
	LANGUAGE_QUERY_PARAM,
	LANGUAGES,
	type Language,
} from "./i18n";

export const absoluteUrl = (path = "/") => `${SITE_URL}${path}`;

/** Language a route renders with, from the root loader's data. */
export function routeLanguage(loaderData: unknown): Language {
	const language = (loaderData as { language?: unknown } | undefined)?.language;
	return isLanguage(language) ? language : DEFAULT_LANGUAGE;
}

/** URL of a public page in a language. Spanish keeps the bare path. */
export function localizedUrl(path: string, language: Language) {
	return language === DEFAULT_LANGUAGE
		? absoluteUrl(path)
		: absoluteUrl(`${path}?${LANGUAGE_QUERY_PARAM}=${language}`);
}

/** Canonical + hreflang + Open Graph + Twitter tags for a public page. */
export function pageSeo({
	path,
	title,
	description,
	language,
}: {
	path: string;
	title: string;
	description: string;
	language: Language;
}) {
	const url = localizedUrl(path, language);
	return {
		meta: [
			{ title },
			{ name: "description", content: description },
			{ property: "og:url", content: url },
			{ property: "og:title", content: title },
			{ property: "og:description", content: description },
			{ name: "twitter:title", content: title },
			{ name: "twitter:description", content: description },
		],
		links: [
			{ rel: "canonical", href: url },
			...LANGUAGES.map(({ code }) => ({
				rel: "alternate",
				hrefLang: code,
				href: localizedUrl(path, code),
			})),
			{
				rel: "alternate",
				hrefLang: "x-default",
				href: absoluteUrl(path),
			},
		],
	};
}

export const jsonLdScript = (data: unknown) => ({
	type: "application/ld+json",
	children: JSON.stringify(data),
});
