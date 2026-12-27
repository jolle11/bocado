/** [un comentario, varios, texto] por idioma. */
const COPY = {
	es: [
		"Tu nutricionista te ha dejado un comentario",
		(n) => `Tu nutricionista te ha dejado ${n} comentarios`,
		"Léelo en Bocado.",
	],
	en: [
		"Your nutritionist left you a comment",
		(n) => `Your nutritionist left you ${n} comments`,
		"Read it in Bocado.",
	],
	fr: [
		"Votre nutritionniste a laissé un commentaire",
		(n) => `Votre nutritionniste a laissé ${n} commentaires`,
		"À lire dans Bocado.",
	],
	de: [
		"Neuer Kommentar aus der Ernährungsberatung",
		(n) => `${n} neue Kommentare aus der Ernährungsberatung`,
		"Jetzt in Bocado lesen.",
	],
	pt: [
		"O teu nutricionista deixou-te um comentário",
		(n) => `O teu nutricionista deixou-te ${n} comentários`,
		"Lê no Bocado.",
	],
	nl: [
		"Je voedingsdeskundige heeft een reactie achtergelaten",
		(n) => `Je voedingsdeskundige heeft ${n} reacties achtergelaten`,
		"Lees het in Bocado.",
	],
	it: [
		"Il tuo nutrizionista ti ha lasciato un commento",
		(n) => `Il tuo nutrizionista ti ha lasciato ${n} commenti`,
		"Leggi in Bocado.",
	],
	ca: [
		"El teu nutricionista t’ha deixat un comentari",
		(n) => `El teu nutricionista t’ha deixat ${n} comentaris`,
		"Llegeix-ho a Bocado.",
	],
	gl: [
		"O teu nutricionista deixouche un comentario",
		(n) => `O teu nutricionista deixouche ${n} comentarios`,
		"Leo en Bocado.",
	],
	eu: [
		"Zure nutrizionistak iruzkin bat utzi dizu",
		(n) => `Zure nutrizionistak ${n} iruzkin utzi dizkizu`,
		"Irakurri Bocadon.",
	],
};

/** Sin el texto del comentario: se vería en la pantalla bloqueada. */
export function commentNotification(count, language) {
	const [one, many, body] = COPY[language] ?? COPY.es;
	return {
		title: count === 1 ? one : many(count),
		body,
		url: "/comments",
		tag: "nutritionist-comments",
	};
}

/** Pasado este tiempo ya no tiene sentido avisar. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Avisa de los comentarios nuevos, un aviso por persona. Se marcan antes de
 * enviar: es preferible perder un aviso que repetirlo cada minuto.
 */
export async function notifyComments({
	pb,
	subscriptionsFor,
	send,
	now = Date.now(),
}) {
	const { items } = await pb.collection("share_comments").getList(1, 200, {
		filter: "notified = false && from_owner = false",
		fields: "id,user,read,created",
		sort: "created",
		skipTotal: true,
	});
	if (items.length === 0) return 0;

	const byUser = Map.groupBy(items, (comment) => comment.user);
	const users = [...byUser.keys()];
	const subscriptions = await subscriptionsFor(users);
	let sent = 0;
	for (const [user, comments] of byUser) {
		for (const comment of comments) {
			await pb
				.collection("share_comments")
				.update(comment.id, { notified: true });
		}
		const fresh = comments.filter(
			(comment) =>
				!comment.read &&
				now - Date.parse(comment.created.replace(" ", "T")) < MAX_AGE_MS,
		);
		const devices = subscriptions.get(user) ?? [];
		if (fresh.length === 0 || devices.length === 0) continue;
		const [record] = await pb.collection("user_preferences").getFullList({
			filter: pb.filter("user = {:user}", { user }),
			fields: "preferences",
		});
		if (record?.preferences?.commentAlerts !== true) continue;
		const payload = commentNotification(
			fresh.length,
			record.preferences.language,
		);
		if (await send(devices, payload)) sent += 1;
	}
	return sent;
}
