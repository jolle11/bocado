import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { flushQueue, queuedMeals, subscribeQueue } from "./offline-queue";
import { createMealRecord } from "./queries";
import { toast } from "./toast";

/** Envía la cola offline al arrancar y cada vez que vuelve la conexión. */
export function useOfflineSync(userId: string | undefined) {
	const queryClient = useQueryClient();

	const flush = useCallback(async () => {
		if (!userId) return;
		const sent = await flushQueue(userId, createMealRecord);
		if (sent > 0) {
			await queryClient.invalidateQueries({ queryKey: ["meals"] });
			toast.success(
				sent === 1
					? "Se ha enviado 1 entrada guardada sin conexión."
					: `Se han enviado ${sent} entradas guardadas sin conexión.`,
			);
		}
	}, [userId, queryClient]);

	useEffect(() => {
		flush();
		window.addEventListener("online", flush);
		return () => window.removeEventListener("online", flush);
	}, [flush]);
}

let cache: { key: string; value: number } = { key: "", value: 0 };

export function usePendingCount(userId: string | undefined) {
	return useSyncExternalStore(
		subscribeQueue,
		() => {
			const count = queuedMeals(userId).length;
			const key = `${userId}:${count}`;
			if (cache.key !== key) cache = { key, value: count };
			return cache.value;
		},
		() => 0,
	);
}
