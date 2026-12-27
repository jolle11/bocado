import type { MealForm } from "./types";

/** Entradas creadas sin conexión, pendientes de enviar a PocketBase. */
export interface QueuedMeal {
	/** También es el id del registro en PocketBase: reenviar nunca duplica. */
	id: string;
	userId: string;
	data: MealForm;
	queuedAt: string;
	/** El servidor la rechazó por sus datos; espera a que el usuario decida. */
	failed?: boolean;
}

const KEY = "bocado:offline-meals-v1";
const listeners = new Set<() => void>();

function read(): QueuedMeal[] {
	try {
		const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

/** Lanza si no cabe: decir "guardado" sin haberlo hecho perdería la entrada. */
function write(items: QueuedMeal[]) {
	localStorage.setItem(KEY, JSON.stringify(items));
	for (const listener of listeners) listener();
}

export function isOffline() {
	return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** Id con el formato de PocketBase (15 caracteres a-z0-9). */
export function newRecordId() {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	return Array.from(
		crypto.getRandomValues(new Uint8Array(15)),
		(byte) => alphabet[byte % alphabet.length],
	).join("");
}

export function queuedMeals(userId: string | undefined) {
	if (typeof window === "undefined" || !userId) return [];
	return read().filter((item) => item.userId === userId);
}

export function enqueueMeal(
	userId: string,
	data: MealForm,
	id: string = newRecordId(),
) {
	const item: QueuedMeal = {
		id,
		userId,
		data,
		queuedAt: new Date().toISOString(),
	};
	write([...read(), item]);
	return item;
}

/** Devuelve si la entrada seguía en la cola. */
export function removeQueuedMeal(id: string) {
	const items = read();
	const rest = items.filter((item) => item.id !== id);
	if (rest.length === items.length) return false;
	write(rest);
	return true;
}

function setFailed(match: (item: QueuedMeal) => boolean, failed: boolean) {
	write(read().map((item) => (match(item) ? { ...item, failed } : item)));
}

export function retryFailedMeals(userId: string) {
	setFailed((item) => item.userId === userId, false);
}

export function discardFailedMeals(userId: string) {
	write(read().filter((item) => item.userId !== userId || !item.failed));
}

export function subscribeQueue(listener: () => void) {
	listeners.add(listener);
	const onStorage = (event: StorageEvent) => event.key === KEY && listener();
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", onStorage);
	};
}

/** El id ya existe: un envío anterior llegó aunque no recibiéramos respuesta. */
export function isDuplicateIdError(error: unknown) {
	const fields = (
		error as { response?: { data?: Record<string, { code?: string }> } }
	)?.response?.data;
	return /not_unique|pk_invalid/.test(fields?.id?.code ?? "");
}

let flushing = false;

/** Entre pestañas solo envía una a la vez. */
function withLock<T>(run: () => Promise<T>, busy: T): Promise<T> {
	if (typeof navigator === "undefined" || !navigator.locks) return run();
	return navigator.locks.request(
		"bocado:offline-queue",
		{ ifAvailable: true },
		(lock) => (lock ? run() : busy),
	) as Promise<T>;
}

/** Envía las entradas pendientes de este usuario; devuelve cuántas se enviaron. */
export async function flushQueue(
	userId: string,
	send: (data: MealForm, id: string) => Promise<unknown>,
) {
	if (flushing || isOffline()) return 0;
	flushing = true;
	try {
		return await withLock(async () => {
			let sent = 0;
			for (const item of queuedMeals(userId)) {
				if (item.failed) continue;
				try {
					await send(item.data, item.id);
				} catch (error) {
					if (!isDuplicateIdError(error)) {
						// Solo un 400 significa "datos no válidos". Red caída, sesión
						// caducada o demasiadas peticiones: se reintenta más tarde.
						if ((error as { status?: number })?.status !== 400) break;
						setFailed((other) => other.id === item.id, true);
						continue;
					}
				}
				removeQueuedMeal(item.id);
				sent += 1;
			}
			return sent;
		}, 0);
	} finally {
		flushing = false;
	}
}
