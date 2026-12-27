const TRACKED_PATHS = new Set([
	"/",
	"/para-nutricionistas",
	"/privacidad",
	"/login",
	"/register",
	"/app",
	"/new",
	"/week",
	"/calendar",
	"/history",
	"/trends",
	"/report",
	"/comments",
	"/settings",
	"/patients",
]);

/** Ruta que se puede enviar a la analítica, o null si podría identificar a alguien. */
export function trackablePath(pathname: string) {
	const path = pathname.replace(/\/+$/, "") || "/";
	return TRACKED_PATHS.has(path) ? path : null;
}
