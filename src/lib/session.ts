import { pb } from "./pocketbase";

const REFRESH_EVERY_MS = 60 * 60 * 1000;
let lastRefresh = 0;
let running: Promise<SessionState> | null = null;

export type SessionState = "valid" | "expired" | "unknown";

function statusOf(error: unknown) {
	return (error as { status?: number })?.status ?? 0;
}

async function refresh(): Promise<SessionState> {
	const token = pb.authStore.token;
	try {
		await pb.collection("users").authRefresh();
		lastRefresh = Date.now();
		return "valid";
	} catch (error) {
		// Solo se cierra la sesión si el servidor la rechaza; sin red no se toca.
		if ([401, 403, 404].includes(statusOf(error))) {
			if (pb.authStore.token === token) pb.authStore.clear();
			return "expired";
		}
		return "unknown";
	}
}

/**
 * Renueva el token (dura 5 días) mientras se usa la app. Con un token caducado
 * PocketBase devuelve listas vacías sin error, y el diario parecería vacío.
 */
export function refreshSession({ force = false } = {}): Promise<SessionState> {
	if (!pb.authStore.token) return Promise.resolve("expired");
	if (!force && Date.now() - lastRefresh < REFRESH_EVERY_MS) {
		return Promise.resolve("valid");
	}
	running ??= refresh().finally(() => {
		running = null;
	});
	return running;
}

/** Al iniciar sesión el token es nuevo: no hace falta renovarlo. */
export function markSessionFresh() {
	lastRefresh = Date.now();
}
