import { clearDrafts } from "./drafts";
import { getMessages } from "./i18n";
import { pb } from "./pocketbase";
import { type Meal, photoKeys } from "./types";
import { deleteUploadthingFiles } from "./uploadthing-files";

const EXPORT_COLLECTIONS = [
	"meals",
	"meal_templates",
	"share_links",
	"share_comments",
	"user_preferences",
	"patients",
] as const;

/** Descarga todos los datos del usuario como JSON (derecho de portabilidad). */
export async function exportAccountData() {
	const user = pb.authStore.record;
	if (!user) throw new Error(getMessages().settings.noSession);
	const entries = await Promise.all(
		EXPORT_COLLECTIONS.map(async (name) => {
			const records = await pb
				.collection(name)
				.getFullList({ batch: 500 })
				.catch(() => []);
			return [name, records] as const;
		}),
	);
	const data = {
		exported_at: new Date().toISOString(),
		user: {
			id: user.id,
			email: user.email,
			name: user.name,
			created: user.created,
		},
		...Object.fromEntries(entries),
	};
	const blob = new Blob([JSON.stringify(data, null, 2)], {
		type: "application/json",
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `bocado-${new Date().toISOString().slice(0, 10)}.json`;
	document.body.append(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

/**
 * Borra la cuenta y todos sus datos. Pide la contraseña para confirmar.
 * Las fotos se borran en el mejor de los casos; el push-worker limpia huérfanas.
 */
export async function deleteAccount(password: string) {
	const user = pb.authStore.record;
	if (!user) throw new Error(getMessages().settings.noSession);
	await pb.collection("users").authWithPassword(user.email, password);

	const meals = await pb
		.collection("meals")
		.getFullList<Meal>({ batch: 500, fields: "photo_key,photos" });
	const keys = meals.flatMap(photoKeys);
	await deleteUploadthingFiles(keys).catch((error) => {
		console.error("Could not delete photos before account deletion", error);
	});

	await pb.collection("users").delete(user.id);
	clearDrafts(user.id);
	pb.authStore.clear();
}
