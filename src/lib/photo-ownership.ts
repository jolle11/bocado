import type PocketBase from "pocketbase";
import { type MealPhoto, photoKeys } from "./types";

// PocketBase limita la longitud del filtro: se consulta por tandas.
const KEYS_PER_QUERY = 10;

/**
 * Devuelve las keys que aparecen en comidas de otros usuarios. Las keys que no
 * están en ninguna comida son subidas recientes sin guardar y se pueden borrar.
 */
export async function keysOwnedByOthers(
	pb: PocketBase,
	userId: string,
	keys: string[],
) {
	const foreign = new Set<string>();
	for (let i = 0; i < keys.length; i += KEYS_PER_QUERY) {
		const chunk = keys.slice(i, i + KEYS_PER_QUERY);
		// `photos ~ key` sobre-selecciona a propósito; la comprobación exacta va abajo.
		const filters = chunk.map(
			(_, index) => `photo_key = {:k${index}} || photos ~ {:k${index}}`,
		);
		const params = Object.fromEntries(
			chunk.map((key, index) => [`k${index}`, key]),
		);
		const meals = await pb.collection("meals").getFullList<{
			user: string;
			photo_key: string;
			photos?: MealPhoto[] | null;
		}>({
			filter: pb.filter(`user != {:userId} && (${filters.join(" || ")})`, {
				...params,
				userId,
			}),
			fields: "user,photo_key,photos",
		});
		for (const meal of meals) {
			for (const key of photoKeys(meal)) {
				if (chunk.includes(key)) foreign.add(key);
			}
		}
	}
	return [...foreign];
}
