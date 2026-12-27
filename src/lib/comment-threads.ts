import type { ShareComment } from "./types";

/** Agrupa cada comentario con sus respuestas, de la más antigua a la más nueva. */
export function commentThreads(comments: ShareComment[]) {
	const ids = new Set(comments.map((comment) => comment.id));
	const isReply = (comment: ShareComment) =>
		Boolean(comment.parent && ids.has(comment.parent));
	return comments
		.filter((comment) => !isReply(comment))
		.map((comment) => ({
			comment,
			replies: comments
				.filter((reply) => reply.parent === comment.id)
				.sort((a, b) => a.created.localeCompare(b.created)),
		}));
}
