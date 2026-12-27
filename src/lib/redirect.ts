/** Ruta interna a la que volver tras entrar; nunca otra web. */
export function safeRedirect(value: unknown) {
	return typeof value === "string" &&
		/^\/(?![/\\])/.test(value) &&
		value.length < 300
		? value
		: undefined;
}

export function validateRedirect(search: Record<string, unknown>): {
	redirect?: string;
} {
	return { redirect: safeRedirect(search.redirect) };
}
