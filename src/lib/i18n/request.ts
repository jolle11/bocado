import { createIsomorphicFn } from "@tanstack/react-start";
import {
	getCookie,
	getRequestHeader,
	getRequestUrl,
	setResponseHeader,
} from "@tanstack/react-start/server";
import {
	getLanguage,
	LANGUAGE_COOKIE,
	LANGUAGE_QUERY_PARAM,
	type Language,
	languageFromUrl,
	resolveRequestLanguage,
} from "./index";

/**
 * Language to render with. On the server it comes from the request, so the
 * HTML (and its SEO tags) is already in the visitor's language; in the browser
 * it's whatever the app is showing.
 */
export const getInitialLanguage = createIsomorphicFn()
	.server((): Language => {
		// The same URL can render in different languages.
		setResponseHeader("Vary", "Cookie, Accept-Language");
		return resolveRequestLanguage({
			query: getRequestUrl().searchParams.get(LANGUAGE_QUERY_PARAM),
			cookie: getCookie(LANGUAGE_COOKIE),
			acceptLanguage: getRequestHeader("accept-language"),
		});
	})
	.client((): Language => languageFromUrl() ?? getLanguage());
