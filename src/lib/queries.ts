import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { endOfDay, startOfDay, subDays } from "date-fns";
import { LANGUAGES, messagesFor } from "./i18n";
import { enqueueMeal, isOffline } from "./offline-queue";
import { pb } from "./pocketbase";
import {
	type Meal,
	type MealForm,
	type MealTemplate,
	type MealTemplateInput,
	normalizeTags,
	type ShareComment,
	type ShareLink,
} from "./types";
import { deleteUploadthingFiles } from "./uploadthing-files";

function pbDate(d: Date) {
	return d.toISOString().replace("T", " ");
}

export function useMealsOfDay(day: Date) {
	const from = pbDate(startOfDay(day));
	const to = pbDate(endOfDay(day));
	return useQuery({
		queryKey: ["meals", "day", from],
		queryFn: () =>
			pb.collection("meals").getFullList<Meal>({
				filter: pb.filter("eaten_at >= {:from} && eaten_at <= {:to}", {
					from,
					to,
				}),
				sort: "-eaten_at",
			}),
	});
}

/**
 * Water entries store no description (the app labels them), so searching for
 * "water" in any of the app's languages matches them by type instead.
 */
export function matchesWaterLabel(text: string) {
	const query = text.trim().toLocaleLowerCase();
	if (query.length < 3) return false;
	return LANGUAGES.some(({ code }) =>
		messagesFor(code).entryTypes.water.toLocaleLowerCase().includes(query),
	);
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

export function useMealsInRange(fromDate: Date, toDate: Date) {
	const from = pbDate(startOfDay(fromDate));
	const to = pbDate(endOfDay(toDate));
	return useQuery({
		queryKey: ["meals", "range", from, to],
		queryFn: () =>
			pb.collection("meals").getFullList<Meal>({
				filter: pb.filter("eaten_at >= {:from} && eaten_at <= {:to}", {
					from,
					to,
				}),
				sort: "eaten_at",
			}),
	});
}

/** Comidas de los últimos `days` días, para rachas y etiquetas. */
export function useRecentMeals(today: Date, days = 120) {
	return useMealsInRange(subDays(today, days - 1), today);
}

export function useMeal(id: string) {
	return useQuery({
		queryKey: ["meals", "detail", id],
		queryFn: () => pb.collection("meals").getOne<Meal>(id),
		enabled: Boolean(id),
	});
}

/** Crea la entrada en PocketBase (sin pasar por la cola offline). */
export function createMealRecord(data: MealForm) {
	const { finished, ...meal } = data;
	return pb.collection("meals").create<Meal>({
		...meal,
		tags: normalizeTags(meal.tags),
		place: meal.place.trim(),
		company: meal.company.trim(),
		unfinished: !finished,
		unfinished_note: finished ? "" : data.unfinished_note.trim(),
		eaten_at: pbDate(new Date(data.eaten_at)),
		user: pb.authStore.record?.id,
	});
}

export function useCreateMeal() {
	const queryClient = useQueryClient();
	return useMutation({
		// "always": sin conexión la guardamos en la cola local en vez de pausarla.
		networkMode: "always",
		mutationFn: async (data: MealForm) => {
			const userId = pb.authStore.record?.id;
			if (isOffline() && userId && data.photos.length === 0) {
				enqueueMeal(userId, data);
				return { queued: true as const };
			}
			return createMealRecord(data);
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meals"] }),
	});
}

export function useUpdateMeal() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: MealForm }) => {
			const { finished, ...meal } = data;
			return pb.collection("meals").update<Meal>(id, {
				...meal,
				tags: normalizeTags(meal.tags),
				place: meal.place.trim(),
				company: meal.company.trim(),
				unfinished: !finished,
				unfinished_note: finished ? "" : data.unfinished_note.trim(),
				eaten_at: pbDate(new Date(data.eaten_at)),
			});
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meals"] }),
	});
}

export function useDeleteMeal() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string) => {
			const meal = await pb.collection("meals").getOne<Meal>(id);
			await pb.collection("meals").delete(id);

			const keys = meal.photos?.length
				? meal.photos.map((photo) => photo.key)
				: [meal.photo_key];
			await deleteUploadthingFiles(keys).catch((cleanupError) => {
				console.error("Could not delete meal photos", cleanupError);
			});
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meals"] }),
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
		mutationFn: (id: string) => pb.collection("meal_templates").delete(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["meal_templates"] }),
	});
}

export function useShareComments(enabled = true) {
	return useQuery({
		enabled,
		staleTime: 60_000,
		queryKey: ["share_comments"],
		queryFn: () =>
			pb
				.collection("share_comments")
				.getFullList<ShareComment>({ sort: "-created", batch: 500 }),
	});
}

export function useMarkCommentsRead() {
	const queryClient = useQueryClient();
	return useMutation({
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
		mutationFn: (id: string) => pb.collection("share_comments").delete(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["share_comments"] }),
	});
}
