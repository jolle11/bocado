import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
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
	pb: Awaited<ReturnType<typeof superuserClient>>,
	token: string,
): Promise<{ link: LinkWithOwner } | { link: null; expired?: true }> {
	let link: LinkWithOwner;
	try {
		link = await pb
			.collection("share_links")
			.getFirstListItem<LinkWithOwner>(
				pb.filter("token = {:token} && active = true", { token }),
				{ expand: "user", fields: "*,expand.user.name" },
			);
	} catch {
		return { link: null };
	}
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
}

function publicComment(comment: ShareComment): PublicComment {
	return {
		id: comment.id,
		meal: comment.meal,
		day: comment.day,
		author_name: comment.author_name,
		body: comment.body,
		created: comment.created,
		read: true,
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

export const getSharedMeals = createServerFn({ method: "GET" })
	.validator(z.object({ token: z.string().min(8).max(64) }))
	.handler(async ({ data }) => {
		if (!isAllowed(clientIp(getRequest()))) {
			return { found: false as const, rateLimited: true as const };
		}

		const pb = await superuserClient();

		const found = await findActiveLink(pb, data.token);
		if (!found.link) {
			return found.expired
				? { found: false as const, expired: true as const }
				: { found: false as const };
		}
		const link = found.link;

		const filters = ["user = {:user}"];
		const filterParams: Record<string, string> = { user: link.user };
		if (link.visible_from) {
			filters.push("eaten_at >= {:visibleFrom}");
			filterParams.visibleFrom = link.visible_from;
		}
		if (link.visible_until) {
			filters.push("eaten_at <= {:visibleUntil}");
			filterParams.visibleUntil = link.visible_until;
		}

		const meals = await pb.collection("meals").getFullList<Meal>({
			filter: pb.filter(filters.join(" && "), filterParams),
			sort: "-eaten_at",
			fields: PUBLIC_FIELDS,
			batch: 500,
		});

		const comments = await pb
			.collection("share_comments")
			.getFullList<ShareComment>({
				filter: pb.filter("share_link = {:link}", { link: link.id }),
				sort: "created",
				batch: 500,
			});

		return {
			found: true as const,
			ownerName: link.expand?.user?.name ?? "",
			meals: meals.map(publicSharedMeal),
			comments: comments.map(publicComment),
			visibleFrom: link.visible_from || null,
			visibleUntil: link.visible_until || null,
		};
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
				error: "Demasiados comentarios. Espera un minuto.",
			};
		}
		const pb = await superuserClient();
		const found = await findActiveLink(pb, data.token);
		if (!found.link) {
			return { ok: false as const, error: "El enlace ya no es válido." };
		}
		const link = found.link;

		if (data.meal) {
			let meal: Meal;
			try {
				meal = await pb
					.collection("meals")
					.getOne<Meal>(data.meal, { fields: "id,user,eaten_at" });
			} catch {
				return { ok: false as const, error: "La comida no existe." };
			}
			if (meal.user !== link.user || !inVisibleRange(link, meal.eaten_at)) {
				return { ok: false as const, error: "La comida no existe." };
			}
		} else if (!inVisibleRange(link, `${data.day}T12:00:00`)) {
			return { ok: false as const, error: "Ese día no está compartido." };
		}

		const comment = await pb.collection("share_comments").create<ShareComment>({
			user: link.user,
			share_link: link.id,
			meal: data.meal ?? "",
			day: data.day,
			author_name: data.author || "Nutricionista",
			body: data.body,
			read: false,
		});
		return { ok: true as const, comment: publicComment(comment) };
	});
