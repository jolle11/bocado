import PocketBase from "pocketbase";

let client: PocketBase | null = null;

function login(pb: PocketBase) {
	return pb
		.collection("_superusers")
		.authWithPassword(
			process.env.PB_SUPERUSER_EMAIL ?? "",
			process.env.PB_SUPERUSER_PASSWORD ?? "",
		);
}

/**
 * Cliente superusuario cacheado.
 *
 * Al reiniciarse, PocketBase invalida los tokens anteriores, pero aquí siguen
 * pareciendo válidos y las consultas devuelven listas vacías en vez de un
 * error. Con `verify` se comprueba el token contra el servidor: hay que usarlo
 * siempre que "no hay resultados" signifique dar un permiso o decir que algo no
 * existe.
 */
export async function superuserClient({ verify = false } = {}) {
	if (!client) {
		client = new PocketBase(
			process.env.POCKETBASE_URL ?? "http://127.0.0.1:8090",
		);
		client.autoCancellation(false);
	}
	if (!client.authStore.isValid) {
		await login(client);
	} else if (verify) {
		try {
			await client.collection("_superusers").authRefresh();
		} catch {
			await login(client);
		}
	}
	return client;
}
