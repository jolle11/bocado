import { useSyncExternalStore } from "react";

export type ToastKind = "error" | "success" | "info";

export interface Toast {
	id: number;
	kind: ToastKind;
	message: string;
	action?: ToastAction;
}

export interface ToastAction {
	label: string;
	run: () => void;
}

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
	for (const listener of listeners) listener();
}

export function dismissToast(id: number) {
	toasts = toasts.filter((toast) => toast.id !== id);
	emit();
}

/** Muestra un aviso breve. Devuelve su id. */
export function toast(
	message: string,
	kind: ToastKind = "info",
	ms = 5000,
	action?: ToastAction,
) {
	const id = nextId++;
	toasts = [...toasts.slice(-2), { id, kind, message, action }];
	emit();
	if (typeof window !== "undefined") {
		window.setTimeout(() => dismissToast(id), ms);
	}
	return id;
}

toast.error = (message: string) => toast(message, "error", 7000);
toast.success = (message: string) => toast(message, "success");

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

const EMPTY: Toast[] = [];

export function useToasts() {
	return useSyncExternalStore(
		subscribe,
		() => toasts,
		() => EMPTY,
	);
}
