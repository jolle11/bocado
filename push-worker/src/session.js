/**
 * Comprueba con el servidor que la sesión sigue valiendo. Si PocketBase se
 * reinicia o cambia la contraseña, un token rechazado devuelve listas vacías
 * sin error: los avisos dejarían de salir y las fotos parecerían huérfanas.
 */
export async function ensureSession(pb, email, password) {
	const superusers = pb.collection("_superusers");
	if (pb.authStore.isValid) {
		try {
			await superusers.authRefresh();
			return;
		} catch {
			pb.authStore.clear();
		}
	}
	await superusers.authWithPassword(email, password);
}
