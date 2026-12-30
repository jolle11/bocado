import { format } from "date-fns";

/** Un día en la URL: "2026-12-29", en la zona horaria de quien mira. */
export function toDayParam(day: Date) {
	return format(day, "yyyy-MM-dd");
}

export function parseDayParam(value: string) {
	const [year, month, day] = value.split("-").map(Number);
	return new Date(year, month - 1, day);
}

/** El valor si es un día que existe; si no, nada. */
export function validDayParam(value: unknown) {
	return typeof value === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		toDayParam(parseDayParam(value)) === value
		? value
		: undefined;
}
