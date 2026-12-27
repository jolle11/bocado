import { isAfter, startOfDay, subDays } from "date-fns";
import type { PatientOverview } from "./share-fn";

/** Saca el token de un enlace compartido pegado entero o suelto. */
export function shareTokenFrom(text: string) {
	const clean = text.trim();
	const match =
		clean.match(/\/share\/([a-z0-9_-]{8,64})(?=[/?#\s]|$)/i) ??
		clean.match(/^([a-z0-9_-]{16,64})$/i);
	return match?.[1] ?? null;
}

/** Días con alguna comida en los últimos 7, contando hoy. */
export function daysLoggedLastWeek(
	overview: Pick<PatientOverview, "recentMeals">,
	today: Date,
) {
	const from = startOfDay(subDays(today, 6));
	return new Set(
		overview.recentMeals
			.map((date) => new Date(date))
			.filter((date) => date >= from)
			.map((date) => startOfDay(date).getTime()),
	).size;
}

export function newReplies(
	overview: Pick<PatientOverview, "replies">,
	lastSeenAt: string | undefined,
) {
	const seen = lastSeenAt ? new Date(lastSeenAt) : new Date(0);
	return overview.replies.filter((date) => isAfter(new Date(date), seen))
		.length;
}
