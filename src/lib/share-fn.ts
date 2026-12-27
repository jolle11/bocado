import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import type PocketBase from "pocketbase";
import { z } from "zod";
import { superuserClient } from "./pocketbase-admin.server";
import { clientIp, createRateLimiter } from "./rate-limit";
import { publicSharedMeal } from "./shared-meal";
import type { Meal, ShareComment, ShareLink } from "./types";

const isAllowed = createRateLimiter({ limit: 60, windowMs: 60_000 });
const isCommentAllowed = createRateLimiter({ limit: 10, windowMs: 60_000 });

type LinkWithOwner = ShareLink & { expand?: { user?: { name?: string } } };

/** Enlace activo y sin caducar, o el motivo por el que no vale. */
async function findActiveLink(
	token: string,
): Promise<{ link: LinkWithOwner } | { link: null; expired?: true }> {
	const find = async (pb: PocketBase) => {
		const links = await pb
			.collection("share_links")
			.getList<LinkWithOwner>(1, 1, {
				filter: pb.filter("token = {:token} && active = true", { token }),
				expand: "user",
				fields: "*,expand.user.name",
				skipTotal: true,
			});
		return links.items[0];
	};
	const link =
		(await find(await superuserClient())) ??
		// PocketBase pudo reiniciarse e invalidar el token: antes de decir que el
		// enlace no existe, se repite con uno comprobado.
		(await find(await superuserClient({ verify: true })));
	if (!link) return { link: null };
	if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
		return { link: null, expired: true };
	}
	return { link };
}

function inVisibleRange(link: ShareLink, isoDate: string) {
	const time = new Date(isoDate).getTime();
	if (link.visible_from && time < new Date(link.visible_from).getTime())
		return false;
	if (link.visible_until && time > new Date(link.visible_until).getTime())
		return false;
	return true;
}

export interface PublicComment {
	id: string;
	meal: string;
	day: string;
	author_name: string;
	body: string;
	created: string;
	read: boolean;
	from_owner: boolean;
}

function publicComment(comment: ShareComment, ownerName = ""): PublicComment {
	return {
		id: comment.id,
		meal: comment.meal,
		day: comment.day,
		author_name: comment.from_owner ? ownerName : comment.author_name,
		body: comment.body,
		created: comment.created,
		read: true,
		from_owner: Boolean(comment.from_owner),
	};
}

const PUBLIC_FIELDS = [
	"id",
	"description",
	"photo_url",
	"photos",
	"entry_type",
	"meal_type",
	"water_ml",
	"unfinished",
	"unfinished_note",
	"hunger_before",
	"fullness_after",
	"mood",
	"place",
	"company",
	"tags",
	"eaten_at",
].join(",");

const tokenSchema = z.string().min(8).max(64);
const MAX_RANGE_MS = 400 * 24 * 60 * 60 * 1000;

function toPocketBaseDate(date: Date) {
	return date.toISOString().replace("T", " ");
}

async function sharedMeals(link: ShareLink, from: Date, to: Date) {
	const pb = await superuserClient();
	const filters = [
		"user = {:user}",
		"eaten_at >= {:from}",
		"eaten_at <= {:to}",
	];
	const params: Record<string, string> = {
		user: link.user,
		from: toPocketBaseDate(from),
		to: toPocketBaseDate(to),
	};
	if (link.visible_from) {
		filters.push("eaten_at >= {:visibleFrom}");
		params.visibleFrom = link.visible_from;
	}
	if (link.visible_until) {
		filters.push("eaten_at <= {:visibleUntil}");
		params.visibleUntil = link.visible_until;
	}
	const meals = await pb.collection("meals").getFullList<Meal>({
		filter: pb.filter(filters.join(" && "), params),
		sort: "-eaten_at",
		fields: PUBLIC_FIELDS,
		batch: 500,
	});
	return meals.map(publicSharedMeal);
}

/** Datos del enlace y sus comentarios. Las comidas se piden aparte, por fechas. */
export const getSharedDiary = createServerFn({ method: "GET" })
	.validator(z.object({ token: tokenSchema }))
	.handler(async ({ data }) => {
		if (!isAllowed(clientIp(getRequest()))) {
			return { found: false as const, rateLimited: true as const };
		}
		const found = await findActiveLink(data.token);
		if (!found.link) {
			return found.expired
				? { found: false as const, expired: true as const }
				: { found: false as const };
		}
		const link = found.link;
		const ownerName = link.expand?.user?.name ?? "";
		const pb = await superuserClient();
		const comments = await pb
			.collection("share_comments")
			.getFullList<ShareComment>({
				filter: pb.filter("share_link = {:link}", { link: link.id }),
				sort: "created",
				batch: 500,
			});

		return {
			found: true as const,
			ownerName,
			comments: comments.map((comment) => publicComment(comment, ownerName)),
			visibleFrom: link.visible_from || null,
			visibleUntil: link.visible_until || null,
		};
	});

export const getSharedMeals = createServerFn({ method: "GET" })
	.validator(
		z
			.object({
				token: tokenSchema,
				from: z.iso.datetime(),
				to: z.iso.datetime(),
			})
			.refine(({ from, to }) => {
				const length = Date.parse(to) - Date.parse(from);
				return length >= 0 && length <= MAX_RANGE_MS;
			}),
	)
	.handler(async ({ data }) => {
		if (!isAllowed(clientIp(getRequest()))) throw new Error("Rate limited");
		const { link } = await findActiveLink(data.token);
		if (!link) throw new Error("Invalid link");
		return sharedMeals(link, new Date(data.from), new Date(data.to));
	});

const MAX_PATIENTS = 100;

export interface PatientOverview {
	token: string;
	status: "active" | "expired" | "invalid";
	ownerName: string;
	/** Horas de las comidas de los últimos 7 días, para contar días en local. */
	recentMeals: string[];
	lastEntry: string | null;
	/** Fechas de las respuestas del paciente a los comentarios. */
	replies: string[];
}

async function patientOverview(token: string): Promise<PatientOverview> {
	const found = await findActiveLink(token);
	const empty = {
		token,
		ownerName: "",
		recentMeals: [],
		lastEntry: null,
		replies: [],
	};
	if (!found.link) {
		return { ...empty, status: found.expired ? "expired" : "invalid" };
	}
	const link = found.link;
	const pb = await superuserClient();
	const visible = [
		"user = {:user}",
		"entry_type != 'water'",
		"entry_type != 'extra'",
		link.visible_from ? "eaten_at >= {:from}" : "",
		link.visible_until ? "eaten_at <= {:until}" : "",
	].filter(Boolean);
	const params = {
		user: link.user,
		from: link.visible_from ?? "",
		until: link.visible_until ?? "",
		// Un día de margen: el navegador recorta según su zona horaria.
		since: toPocketBaseDate(new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)),
	};
	const [recent, last, replies] = await Promise.all([
		pb.collection("meals").getFullList<Meal>({
			filter: pb.filter(
				[...visible, "eaten_at >= {:since}"].join(" && "),
				params,
			),
			fields: "eaten_at",
			batch: 500,
		}),
		pb.collection("meals").getList<Meal>(1, 1, {
			filter: pb.filter(visible.join(" && "), params),
			sort: "-eaten_at",
			fields: "eaten_at",
			skipTotal: true,
		}),
		pb.collection("share_comments").getList<ShareComment>(1, 50, {
			filter: pb.filter("share_link = {:link} && from_owner = true", {
				link: link.id,
			}),
			sort: "-created",
			fields: "created",
			skipTotal: true,
		}),
	]);
	return {
		token,
		status: "active",
		ownerName: link.expand?.user?.name ?? "",
		recentMeals: recent.map((meal) => meal.eaten_at),
		lastEntry: last.items[0]?.eaten_at ?? null,
		replies: replies.items.map((reply) => reply.created),
	};
}

/**
 * Resumen de varios diarios para el panel del nutricionista. No da más acceso
 * que abrir cada enlace: hay que conocer su token.
 */
export const getPatientsOverview = createServerFn({ method: "POST" })
	.validator(z.object({ tokens: z.array(tokenSchema).max(MAX_PATIENTS) }))
	.handler(async ({ data }) => {
		if (!isAllowed(clientIp(getRequest()))) throw new Error("Rate limited");
		const result: PatientOverview[] = [];
		// De diez en diez para no saturar PocketBase.
		for (let i = 0; i < data.tokens.length; i += 10) {
			result.push(
				...(await Promise.all(
					data.tokens.slice(i, i + 10).map(patientOverview),
				)),
			);
		}
		return result;
	});

export const addSharedComment = createServerFn({ method: "POST" })
	.validator(
		z
			.object({
				token: z.string().min(8).max(64),
				meal: z
					.string()
					.regex(/^[a-z0-9]{1,32}$/i)
					.optional(),
				day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
				author: z.string().trim().max(80),
				body: z.string().trim().min(1, "Escribe un comentario").max(2000),
			})
			.strict(),
	)
	.handler(async ({ data }) => {
		if (!isCommentAllowed(clientIp(getRequest()))) {
			return {
				ok: false as const,
				error: "rate_limited" as const,
			};
		}
		const found = await findActiveLink(data.token);
		if (!found.link) {
			return { ok: false as const, error: "invalid_link" as const };
		}
		const link = found.link;
		const pb = await superuserClient();

		if (data.meal) {
			let meal: Meal;
			try {
				meal = await pb
					.collection("meals")
					.getOne<Meal>(data.meal, { fields: "id,user,eaten_at" });
			} catch {
				return { ok: false as const, error: "meal_not_found" as const };
			}
			if (meal.user !== link.user || !inVisibleRange(link, meal.eaten_at)) {
				return { ok: false as const, error: "meal_not_found" as const };
			}
		} else if (!inVisibleRange(link, `${data.day}T12:00:00`)) {
			return { ok: false as const, error: "day_not_shared" as const };
		}

		const comment = await pb.collection("share_comments").create<ShareComment>({
			user: link.user,
			share_link: link.id,
			meal: data.meal ?? "",
			day: data.day,
			author_name: data.author,
			body: data.body,
			read: false,
		});
		return { ok: true as const, comment: publicComment(comment) };
	});
