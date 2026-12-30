import {
	keepPreviousData,
	type QueryClient,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { endOfDay, startOfDay, subDays } from "date-fns";
import { getMessages } from "./i18n";
import { enqueueMeal, isOffline, newRecordId } from "./offline-queue";
import { pb } from "./pocketbase";
import { toast } from "./toast";
import {
	type Meal,
	type MealForm,
	type MealTemplate,
	type MealTemplateInput,
	normalizeTags,
	type Patient,
	photoKeys,
	type ShareComment,
	type ShareLink,
} from "./types";
import { deleteUploadthingFiles } from "./uploadthing-files";

function pbDate(d: Date) {
	return d.toISOString().replace("T", " ");
}

/** "Agua" en los idiomas de la app, sin tener que cargarlos todos. */
export const WATER_LABELS = [
	"agua",
	"water",
	"eau",
	"wasser",
	"água",
	"acqua",
	"aigua",
	"auga",
	"ura",
];

/**
 * Water entries store no description (the app labels them), so searching for
 * "water" in any of the app's languages matches them by type instead.
 */
export function matchesWaterLabel(text: string) {
	const query = text.trim().toLocaleLowerCase();
	if (query.length < 3) return false;
	return WATER_LABELS.some((label) => label.includes(query));
}

/** Filtro de PocketBase para buscar texto y/o etiqueta en el historial. */
export function historyFilter({
	search = "",
	tag = "",
}: {
	search?: string;
	tag?: string;
}) {
	const parts: string[] = [];
	const params: Record<string, string> = {};
	const text = search.trim();
	if (text) {
		const water = matchesWaterLabel(text) ? " || entry_type = 'water'" : "";
		parts.push(
			`(description ~ {:q} || unfinished_note ~ {:q} || place ~ {:q} || company ~ {:q}${water})`,
		);
		params.q = text;
	}
	if (tag) {
		parts.push("tags ~ {:tag}");
		params.tag = `"${tag}"`;
	}
	return parts.length ? pb.filter(parts.join(" && "), params) : "";
}

export function useMealHistory({
	search = "",
	tag = "",
}: {
	search?: string;
	tag?: string;
} = {}) {
	const filter = historyFilter({ search, tag });
	return useInfiniteQuery({
		queryKey: ["meals", "history", search.trim(), tag],
		queryFn: ({ pageParam }) =>
			pb
				.collection("meals")
				.getList<Meal>(pageParam, 30, { sort: "-eaten_at", filter }),
		initialPageParam: 1,
		getNextPageParam: (lastPage) =>
			lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
	});
}

/** Entradas entre dos días. Con `fields` se piden solo esos campos. */
function fetchMealsBetween(fromDate: Date, toDate: Date, fields?: string) {
	return pb.collection("meals").getFullList<Meal>({
		filter: pb.filter("eaten_at >= {:from} && eaten_at <= {:to}", {
			from: pbDate(startOfDay(fromDate)),
			to: pbDate(endOfDay(toDate)),
		}),
		sort: "eaten_at",
		batch: 500,
		...(fields ? { fields } : {}),
	});
}

function rangeKey(fromDate: Date, toDate: Date) {
	return [pbDate(startOfDay(fromDate)), pbDate(endOfDay(toDate))];
}

export function useMealsInRange(fromDate: Date, toDate: Date) {
	return useQuery({
		queryKey: ["meals", "range", ...rangeKey(fromDate, toDate)],
		queryFn: () => fetchMealsBetween(fromDate, toDate),
	});
}

/**
 * Lo mínimo para calcular rachas. Va fuera de la clave "meals" para no
 * guardarse en el dispositivo.
 */
export function useStreakMeals(today: Date, days: number) {
	const from = subDays(today, days - 1);
	return useQuery({
		queryKey: ["meal_stats", "streaks", ...rangeKey(from, today)],
		queryFn: () =>
			fetchMealsBetween(from, today, "eaten_at,entry_type,water_ml"),
		placeholderData: keepPreviousData,
	});
}

/** Etiquetas usadas en los últimos meses, de más a menos frecuentes. */
export function useKnownTags(today: Date) {
	const from = subDays(today, 119);
	return useQuery({
		queryKey: ["meal_stats", "tags", ...rangeKey(from, today)],
		queryFn: async () => {
			const meals = await pb
				.collection("meals")
				.getFullList<Pick<Meal, "tags">>({
					filter: pb.filter("eaten_at >= {:from} && tags:length > 0", {
						from: pbDate(startOfDay(from)),
					}),
					fields: "tags",
					batch: 500,
				});
			return rankTags(meals);
		},
	});
}

export function rankTags(meals: Pick<Meal, "tags">[]) {
	const counts = new Map<string, number>();
	for (const meal of meals) {
		for (const tag of normalizeTags(meal.tags)) {
			counts.set(tag, (counts.get(tag) ?? 0) + 1);
		}
	}
	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.map(([tag]) => tag);
}

export function useTrendMeals(fromDate: Date, toDate: Date) {
	return useQuery({
		queryKey: ["meal_stats", "trends", ...rangeKey(fromDate, toDate)],
		queryFn: () =>
			fetchMealsBetween(
				fromDate,
				toDate,
				"eaten_at,entry_type,meal_type,hunger_before,fullness_after,mood,tags",
			),
	});
}

/** Vuelve a pedir las comidas después de un cambio. */
export async function refreshMeals(queryClient: QueryClient) {
	const keys = [["meals"], ["meal_stats"]];
	// Una primera carga aún en curso no se repite al invalidar, y su respuesta
	// puede ser anterior al cambio: se cancela para pedirla de nuevo.
	await Promise.all(
		keys.map((queryKey) => queryClient.cancelQueries({ queryKey })),
	);
	await Promise.all(
		keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
	);
}

export function useMeal(id: string) {
	return useQuery({
		queryKey: ["meals", "detail", id],
		queryFn: () => pb.collection("meals").getOne<Meal>(id),
		enabled: Boolean(id),
	});
}

/**
 * La entrada tal y como está ahora en el servidor, para editarla. Partir de la
 * copia guardada en el dispositivo podría borrar fotos añadidas en otro.
 */
export function useFreshMeal(id: string) {
	const query = useQuery({
		queryKey: ["meals", "detail", id],
		queryFn: () => pb.collection("meals").getOne<Meal>(id),
		enabled: Boolean(id),
		staleTime: 0,
		refetchOnMount: "always",
	});
	return {
		meal: query.isFetchedAfterMount && query.isSuccess ? query.data : undefined,
		isOffline: query.fetchStatus === "paused" && !query.isFetchedAfterMount,
		isError: query.isError,
	};
}

function mealRecord(data: MealForm) {
	const { finished, ...meal } = data;
	return {
		...meal,
		tags: normalizeTags(meal.tags),
		place: meal.place.trim(),
		company: meal.company.trim(),
		unfinished: !finished,
		unfinished_note: finished ? "" : data.unfinished_note.trim(),
		eaten_at: pbDate(new Date(data.eaten_at)),
	};
}

/** Crea la entrada en PocketBase (sin pasar por la cola offline). */
export function createMealRecord(data: MealForm, id: string = newRecordId()) {
	return pb.collection("meals").create<Meal>({
		...mealRecord(data),
		user: pb.authStore.record?.id,
		// Las colas de versiones anteriores usaban ids que PocketBase no admite.
		...(/^[a-z0-9]{15}$/.test(id) ? { id } : {}),
	});
}

export function useCreateMeal() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { handlesError: true },
		mutationFn: async (data: MealForm) => {
			const userId = pb.authStore.record?.id;
			const canQueue = Boolean(userId) && data.photos.length === 0;
			const id = newRecordId();
			if (isOffline() && userId && canQueue) {
				enqueueMeal(userId, data, id);
				return { queued: true as const, id };
			}
			try {
				return await createMealRecord(data, id);
			} catch (error) {
				// Hay wifi pero no internet. Como el id es el mismo, si la petición
				// llegó a guardarse, reenviarla no la duplica.
				const isNetworkError = !(error as { status?: number })?.status;
				if (!isNetworkError || !userId || !canQueue) throw error;
				enqueueMeal(userId, data, id);
				return { queued: true as const, id };
			}
		},
		onSuccess: () => refreshMeals(queryClient),
	});
}

/** La entrada cambió en otro sitio mientras se editaba. */
export class MealConflictError extends Error {}

export function useUpdateMeal() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { handlesError: true },
		mutationFn: async ({
			id,
			data,
			expectedUpdated,
		}: {
			id: string;
			data: MealForm;
			/** `updated` de la versión que se abrió para editar. */
			expectedUpdated: string;
		}) => {
			const current = await pb
				.collection("meals")
				.getOne<Meal>(id, { fields: "updated" });
			if (current.updated !== expectedUpdated) throw new MealConflictError();
			return pb.collection("meals").update<Meal>(id, mealRecord(data));
		},
		onSuccess: () => refreshMeals(queryClient),
	});
}

const UNDO_MS = 7000;

/** Avisa de lo borrado y permite volver a crearlo tal y como estaba. */
function offerUndo({
	message,
	collection,
	record,
	refresh,
}: {
	message: string;
	collection: string;
	record: { created?: string; updated?: string };
	refresh: () => Promise<unknown>;
}) {
	const { created: _c, updated: _u, ...data } = record;
	toast(message, "info", UNDO_MS, {
		label: getMessages().common.undo,
		run: async () => {
			try {
				await pb.collection(collection).create(data);
				await refresh();
			} catch (error) {
				console.error("Could not restore record", error);
				toast.error(getMessages().common.actionError);
			}
		},
	});
}

/** Borra la entrada y ofrece deshacerlo; las fotos se borran al pasar el plazo. */
export function useDeleteMeal() {
	const queryClient = useQueryClient();

	async function restore(meal: Meal) {
		const { created: _c, updated: _u, ...record } = meal;
		try {
			await pb.collection("meals").create(record);
			await refreshMeals(queryClient);
		} catch (error) {
			console.error("Could not restore meal", error);
			toast.error(getMessages().common.actionError);
		}
	}

	return useMutation({
		mutationFn: async (id: string) => {
			const meal = await pb.collection("meals").getOne<Meal>(id);
			await pb.collection("meals").delete(id);
			return meal;
		},
		onSuccess: (meal) => {
			let undone = false;
			const t = getMessages();
			toast(t.meal.deleted, "info", UNDO_MS, {
				label: t.common.undo,
				run: () => {
					undone = true;
					void restore(meal);
				},
			});
			// Si se cierra la app antes, las recoge la limpieza de fotos huérfanas.
			window.setTimeout(() => {
				if (undone) return;
				deleteUploadthingFiles(photoKeys(meal)).catch((error) => {
					console.error("Could not delete meal photos", error);
				});
			}, UNDO_MS + 500);
			return refreshMeals(queryClient);
		},
	});
}

/** Borra una entrada sin fotos recién creada (deshacer). */
export function useRemoveEntry() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => pb.collection("meals").delete(id),
		onSuccess: () => refreshMeals(queryClient),
	});
}

export function useShareLinks() {
	return useQuery({
		queryKey: ["share_links"],
		queryFn: () =>
			pb.collection("share_links").getFullList<ShareLink>({ sort: "-created" }),
	});
}

export function useCreateShareLink() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			expiresAt,
			visibleFrom,
			visibleUntil,
		}: {
			expiresAt: Date | null;
			visibleFrom: Date | null;
			visibleUntil: Date | null;
		}) =>
			pb.collection("share_links").create<ShareLink>({
				user: pb.authStore.record?.id,
				token: crypto.randomUUID().replaceAll("-", ""),
				active: true,
				expires_at: expiresAt ? pbDate(expiresAt) : "",
				visible_from: visibleFrom ? pbDate(startOfDay(visibleFrom)) : "",
				visible_until: visibleUntil ? pbDate(endOfDay(visibleUntil)) : "",
			}),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_links"] }),
	});
}

export function useDeleteShareLink() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => pb.collection("share_links").delete(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_links"] }),
	});
}

export function useMealTemplates() {
	return useQuery({
		queryKey: ["meal_templates"],
		queryFn: () =>
			pb
				.collection("meal_templates")
				.getFullList<MealTemplate>({ sort: "-use_count,-last_used_at,name" }),
	});
}

export function useCreateMealTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { handlesError: true },
		mutationFn: (data: MealTemplateInput) =>
			pb.collection("meal_templates").create<MealTemplate>({
				...data,
				name: data.name.trim(),
				description: data.description.trim(),
				user: pb.authStore.record?.id,
			}),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["meal_templates"] }),
	});
}

export function useRenameMealTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, name }: { id: string; name: string }) =>
			pb.collection("meal_templates").update<MealTemplate>(id, { name }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["meal_templates"] }),
	});
}

/** Suma un uso al favorito para ordenarlos por los más usados. */
export function useTrackTemplateUse() {
	const queryClient = useQueryClient();
	return useMutation({
		// Es solo para ordenar: que falle no le importa a nadie.
		meta: { handlesError: true },
		mutationFn: (id: string) =>
			pb.collection("meal_templates").update<MealTemplate>(id, {
				"use_count+": 1,
				last_used_at: pbDate(new Date()),
			}),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["meal_templates"] }),
	});
}

export function useDeleteMealTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (template: MealTemplate) => {
			await pb.collection("meal_templates").delete(template.id);
			return template;
		},
		onSuccess: (template) => {
			const refresh = () =>
				queryClient.invalidateQueries({ queryKey: ["meal_templates"] });
			offerUndo({
				message: getMessages().settings.favoriteDeleted,
				collection: "meal_templates",
				record: template,
				refresh,
			});
			return refresh();
		},
	});
}

export function useShareComments(enabled = true) {
	return useQuery({
		enabled,
		staleTime: 60_000,
		queryKey: ["share_comments"],
		queryFn: async () => {
			const comments = await pb
				.collection("share_comments")
				.getFullList<ShareComment>({ sort: "-created", batch: 500 });
			const ownName = pb.authStore.record?.name ?? "";
			return comments.map((comment) =>
				comment.from_owner ? { ...comment, author_name: ownName } : comment,
			);
		},
	});
}

export function useMarkCommentsRead() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { handlesError: true },
		mutationFn: async (ids: string[]) => {
			await Promise.all(
				ids.map((id) =>
					pb.collection("share_comments").update(id, { read: true }),
				),
			);
		},
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_comments"] }),
	});
}

export function useDeleteComment() {
	const queryClient = useQueryClient();
	return useMutation({
		/** El comentario y sus respuestas. */
		mutationFn: async (ids: string[]) => {
			for (const id of ids) await pb.collection("share_comments").delete(id);
		},
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_comments"] }),
	});
}

/** Respuesta del paciente a un comentario; la ve quien abra el enlace. */
export function useReplyToComment() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ to, body }: { to: ShareComment; body: string }) =>
			pb.collection("share_comments").create<ShareComment>({
				user: pb.authStore.record?.id,
				share_link: to.share_link,
				meal: to.meal,
				day: to.day,
				parent: to.id,
				body: body.trim(),
				from_owner: true,
				read: true,
			}),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_comments"] }),
	});
}

export function usePatients(enabled = true) {
	return useQuery({
		enabled,
		queryKey: ["patients"],
		queryFn: () =>
			pb.collection("patients").getFullList<Patient>({ sort: "alias,created" }),
	});
}

export function useAddPatient() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ token, alias }: { token: string; alias: string }) =>
			pb.collection("patients").create<Patient>({
				user: pb.authStore.record?.id,
				token,
				alias: alias.trim().slice(0, 80),
				last_seen_at: pbDate(new Date()),
			}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["patients"] }),
	});
}

export function useUpdatePatient() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, ...data }: { id: string } & Partial<Patient>) =>
			pb.collection("patients").update<Patient>(id, data),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["patients"] }),
	});
}

export function useDeletePatient() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (patient: Patient) => {
			await pb.collection("patients").delete(patient.id);
			return patient;
		},
		onSuccess: (patient) => {
			const refresh = () =>
				queryClient.invalidateQueries({ queryKey: ["patients"] });
			offerUndo({
				message: getMessages().patients.removed,
				collection: "patients",
				record: patient,
				refresh,
			});
			return refresh();
		},
	});
}
