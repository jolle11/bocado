export const REMINDER_TYPES = ["desayuno", "comida", "cena"];

/** Textos por idioma (preferences.language de la app). */
const COPY = {
	es: {
		desayuno: {
			title: "¿Ya has desayunado?",
			body: "Añádelo a tu diario de Bocado.",
		},
		comida: { title: "¿Ya has comido?", body: "Registra tu comida en Bocado." },
		cena: { title: "¿Ya has cenado?", body: "Añade tu cena al diario." },
	},
	en: {
		desayuno: {
			title: "Had breakfast yet?",
			body: "Add it to your Bocado diary.",
		},
		comida: { title: "Had lunch yet?", body: "Log your lunch in Bocado." },
		cena: { title: "Had dinner yet?", body: "Add your dinner to the diary." },
	},
	fr: {
		desayuno: {
			title: "Vous avez pris votre petit-déjeuner ?",
			body: "Ajoutez-le à votre journal Bocado.",
		},
		comida: {
			title: "Vous avez déjeuné ?",
			body: "Notez votre déjeuner dans Bocado.",
		},
		cena: {
			title: "Vous avez dîné ?",
			body: "Ajoutez votre dîner au journal.",
		},
	},
	de: {
		desayuno: {
			title: "Schon gefrühstückt?",
			body: "Trag es in dein Bocado-Tagebuch ein.",
		},
		comida: {
			title: "Schon zu Mittag gegessen?",
			body: "Erfasse dein Mittagessen in Bocado.",
		},
		cena: {
			title: "Schon zu Abend gegessen?",
			body: "Trag dein Abendessen ins Tagebuch ein.",
		},
	},
	pt: {
		desayuno: {
			title: "Já tomaste o pequeno-almoço?",
			body: "Adiciona-o ao teu diário do Bocado.",
		},
		comida: { title: "Já almoçaste?", body: "Regista o teu almoço no Bocado." },
		cena: { title: "Já jantaste?", body: "Adiciona o teu jantar ao diário." },
	},
	nl: {
		desayuno: {
			title: "Al ontbeten?",
			body: "Voeg het toe aan je Bocado-dagboek.",
		},
		comida: { title: "Al geluncht?", body: "Leg je lunch vast in Bocado." },
		cena: {
			title: "Al gegeten vanavond?",
			body: "Voeg je avondeten toe aan het dagboek.",
		},
	},
	it: {
		desayuno: {
			title: "Hai già fatto colazione?",
			body: "Aggiungila al tuo diario di Bocado.",
		},
		comida: {
			title: "Hai già pranzato?",
			body: "Registra il tuo pranzo su Bocado.",
		},
		cena: { title: "Hai già cenato?", body: "Aggiungi la tua cena al diario." },
	},
	ca: {
		desayuno: {
			title: "Ja has esmorzat?",
			body: "Afegeix-ho al teu diari de Bocado.",
		},
		comida: { title: "Ja has dinat?", body: "Registra el teu dinar a Bocado." },
		cena: { title: "Ja has sopat?", body: "Afegeix el teu sopar al diari." },
	},
	gl: {
		desayuno: {
			title: "Xa almorzaches?",
			body: "Engádeo ao teu diario de Bocado.",
		},
		comida: {
			title: "Xa xantaches?",
			body: "Rexistra o teu xantar en Bocado.",
		},
		cena: { title: "Xa ceaches?", body: "Engade a túa cea ao diario." },
	},
	eu: {
		desayuno: {
			title: "Gosaldu duzu jada?",
			body: "Gehitu zure Bocado egunerokora.",
		},
		comida: {
			title: "Bazkaldu duzu jada?",
			body: "Erregistratu zure bazkaria Bocadon.",
		},
		cena: {
			title: "Afaldu duzu jada?",
			body: "Gehitu zure afaria egunerokora.",
		},
	},
};

export function localDateTime(date, timeZone) {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	}).formatToParts(date);
	const part = (type) => parts.find((value) => value.type === type)?.value;
	return {
		day: `${part("year")}-${part("month")}-${part("day")}`,
		time: `${part("hour")}:${part("minute")}`,
	};
}

/** Margen mínimo tras la hora elegida para que un tick (cada 5 min) lo pille. */
export const MIN_WINDOW_MINUTES = 60;

function toMinutes(time) {
	const [h, m] = String(time).split(":").map(Number);
	return Number.isInteger(h) && Number.isInteger(m) ? h * 60 + m : null;
}

/**
 * El usuario solo edita `time`; `windowEnd` es un valor por defecto. Si la hora
 * elegida queda pegada o por detrás de `windowEnd`, ampliamos la ventana para
 * no perder el recordatorio en silencio. Nunca cruza la medianoche.
 */
export function isReminderDue(preference, localTime) {
	if (preference?.enabled !== true) return false;
	const start = toMinutes(preference.time);
	const now = toMinutes(localTime);
	if (start === null || now === null) return false;
	const end = Math.min(
		23 * 60 + 59,
		Math.max(toMinutes(preference.windowEnd) ?? 0, start + MIN_WINDOW_MINUTES),
	);
	return now >= start && now <= end;
}

export function mealWasRegistered(meals, mealType, localDay, timeZone) {
	return meals.some(
		(meal) =>
			meal.entry_type !== "water" &&
			meal.entry_type !== "extra" &&
			meal.meal_type === mealType &&
			localDateTime(parsePocketBaseDate(meal.eaten_at), timeZone).day ===
				localDay,
	);
}

function parsePocketBaseDate(value) {
	const iso = value.replace(" ", "T");
	return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

export function notificationFor(mealType, localDay, language) {
	const copy = COPY[language] ?? COPY.es;
	return {
		...copy[mealType],
		url: `/new?mealType=${mealType}`,
		tag: `meal-reminder-${mealType}-${localDay}`,
	};
}

/** PocketBase responde 400 con `validation_not_unique` si ya se envió hoy. */
export function isDuplicateDeliveryError(error) {
	if (error?.status !== 400) return false;
	const fields = error?.response?.data ?? error?.data?.data ?? {};
	return Object.values(fields).some(
		(field) => field?.code === "validation_not_unique",
	);
}
