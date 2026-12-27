import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getMessages } from "./i18n";
import { flushQueue, queuedMeals, subscribeQueue } from "./offline-queue";
import { createMealRecord } from "./queries";
import { refreshSession } from "./session";
import { toast } from "./toast";

/** Función que envía ahora la cola offline. */
export function useFlushQueue(userId: string | undefined) {
	const queryClient = useQueryClient();

	return useCallback(async () => {
		if (!userId || !queuedMeals(userId).some((item) => !item.failed)) return;
		// Con la sesión caducada el servidor rechazaría entradas correctas.
		if ((await refreshSession({ force: true })) !== "valid") return;
		const sent = await flushQueue(userId, createMealRecord);
		if (sent > 0) {
			await queryClient.invalidateQueries({ queryKey: ["meals"] });
			await queryClient.invalidateQueries({ queryKey: ["meal_stats"] });
			toast.success(getMessages().today.offlineSent(sent));
		}
	}, [userId, queryClient]);
}

/** Envía la cola offline al arrancar y cada vez que vuelve la conexión. */
export function useOfflineSync(userId: string | undefined) {
	const flush = useFlushQueue(userId);

	useEffect(() => {
		flush();
		const onVisible = () => document.visibilityState === "visible" && flush();
		// `online` no siempre llega (wifi sin salida a internet): también al volver
		// a la app y cada minuto mientras quede algo por enviar.
		const timer = window.setInterval(flush, 60_000);
		window.addEventListener("online", flush);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			window.clearInterval(timer);
			window.removeEventListener("online", flush);
			document.removeEventListener("visibilitychange", onVisible);
		};
	}, [flush]);
}

/** Entradas por enviar y entradas que el servidor ha rechazado. */
export function useQueueCounts(userId: string | undefined) {
	// Un texto como snapshot: es estable entre lecturas.
	const snapshot = useSyncExternalStore(
		subscribeQueue,
		() => {
			const items = queuedMeals(userId);
			const failed = items.filter((item) => item.failed).length;
			return `${items.length - failed}:${failed}`;
		},
		() => "0:0",
	);
	const [pending, failed] = snapshot.split(":").map(Number);
	return { pending, failed };
}
