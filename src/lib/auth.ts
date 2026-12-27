import type { AuthRecord } from "pocketbase";
import { useEffect, useState, useSyncExternalStore } from "react";
import { clearDrafts } from "./drafts";
import { pb } from "./pocketbase";
import { disablePushNotifications } from "./push-notifications";
import { mealCacheStorageKey } from "./query-persistence";
import { markSessionFresh, refreshSession } from "./session";

// pb.authStore.record devuelve un objeto nuevo en cada lectura (parsea
// localStorage), así que cacheamos el snapshot (keyed por token) para
// useSyncExternalStore.
let cachedToken: string | undefined;
let cachedRecord: AuthRecord = null;

function getSnapshot() {
	const token = pb.authStore.token;
	if (token !== cachedToken) {
		cachedToken = token;
		cachedRecord = pb.authStore.record;
	}
	return cachedRecord;
}

function subscribe(callback: () => void) {
	return pb.authStore.onChange(callback);
}

export function useAuth() {
	const record = useSyncExternalStore(subscribe, getSnapshot, () => null);
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		setIsReady(true);
	}, []);

	return {
		user: record,
		isLoggedIn: record !== null,
		isReady,
	};
}

export async function login(email: string, password: string) {
	await pb.collection("users").authWithPassword(email, password);
	markSessionFresh();
}

export async function register(email: string, password: string, name: string) {
	await pb.collection("users").create({
		email,
		password,
		passwordConfirm: password,
		name,
	});
	await login(email, password);
}

export async function logout() {
	// Mientras aún hay sesión: quita la suscripción push de este dispositivo
	// para que el siguiente usuario no reciba los avisos del anterior.
	await disablePushNotifications().catch((error) => {
		console.error("Could not remove push subscription on logout", error);
	});
	const userId = pb.authStore.record?.id;
	if (userId) clearDrafts(userId);
	pb.authStore.clear();
	if (userId) localStorage.removeItem(mealCacheStorageKey(userId));
	await clearCachedPages();
}

/** Quita del service worker las páginas visitadas con esta cuenta. */
async function clearCachedPages() {
	if (typeof caches === "undefined") return;
	try {
		for (const name of await caches.keys()) {
			if (name.startsWith("bocado-pages-")) await caches.delete(name);
		}
	} catch (error) {
		console.error("Could not clear cached pages", error);
	}
}

/** Renueva la sesión al abrir la app y al volver a ella. */
export function useSessionRefresh() {
	useEffect(() => {
		const refresh = () => {
			if (document.visibilityState === "visible") void refreshSession();
		};
		refresh();
		document.addEventListener("visibilitychange", refresh);
		window.addEventListener("online", refresh);
		return () => {
			document.removeEventListener("visibilitychange", refresh);
			window.removeEventListener("online", refresh);
		};
	}, []);
}

export async function requestPasswordReset(email: string) {
	await pb.collection("users").requestPasswordReset(email);
}

export async function confirmPasswordReset(token: string, password: string) {
	await pb.collection("users").confirmPasswordReset(token, password, password);
}

/** Cambiar la contraseña invalida todas las sesiones: se vuelve a entrar aquí. */
export async function changePassword(current: string, next: string) {
	const user = pb.authStore.record;
	if (!user) throw new Error("No session");
	await pb.collection("users").update(user.id, {
		oldPassword: current,
		password: next,
		passwordConfirm: next,
	});
	await login(user.email, next);
}
