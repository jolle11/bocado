import type { MealForm } from "./types";

/** Entradas creadas sin conexión, pendientes de enviar a PocketBase. */
export interface QueuedMeal {
	id: string;
	userId: string;
	data: MealForm;
	queuedAt: string;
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

function write(items: QueuedMeal[]) {
	try {
		localStorage.setItem(KEY, JSON.stringify(items));
	} catch {}
	for (const listener of listeners) listener();
}

export function isOffline() {
	return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function queuedMeals(userId: string | undefined) {
	if (typeof window === "undefined" || !userId) return [];
	return read().filter((item) => item.userId === userId);
}

export function enqueueMeal(userId: string, data: MealForm) {
	const item: QueuedMeal = {
		id: crypto.randomUUID(),
		userId,
		data,
		queuedAt: new Date().toISOString(),
	};
	write([...read(), item]);
	return item;
}

export function removeQueuedMeal(id: string) {
	write(read().filter((item) => item.id !== id));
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

let flushing = false;

/** Envía las entradas pendientes de este usuario; devuelve cuántas se enviaron. */
export async function flushQueue(
	userId: string,
	send: (data: MealForm) => Promise<unknown>,
) {
	if (flushing || isOffline()) return 0;
	flushing = true;
	let sent = 0;
	try {
		for (const item of queuedMeals(userId)) {
			try {
				await send(item.data);
				removeQueuedMeal(item.id);
				sent += 1;
			} catch (error) {
				// Error de red: se reintenta más tarde. Error de validación: se descarta.
				const status = (error as { status?: number })?.status ?? 0;
				if (status >= 400 && status < 500) removeQueuedMeal(item.id);
				else break;
			}
		}
	} finally {
		flushing = false;
	}
	return sent;
}
