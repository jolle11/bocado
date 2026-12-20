import { format } from "date-fns";
import { MealForm } from "#/components/meal-form/meal-form";
import { useT } from "#/lib/i18n";
import { useCreateMeal, useMeal, useUpdateMeal } from "#/lib/queries";
import { toast } from "#/lib/toast";
import {
	EMPTY_MEAL_CONTEXT,
	type Meal,
	type MealForm as MealFormValues,
	type MealType,
	normalizeEntryType,
	normalizeTags,
} from "#/lib/types";

function suggestMealType(): MealType {
	const h = new Date().getHours();
	if (h < 11) return "desayuno";
	if (h < 13) return "almuerzo";
	if (h < 16) return "comida";
	if (h < 19) return "merienda";
	if (h < 23) return "cena";
	return "snack";
}

/** Fecha elegida (yyyy-MM-dd) con la hora actual, o ahora si no hay fecha. */
function initialEatenAt(date?: string) {
	const now = new Date();
	return date
		? `${date}T${format(now, "HH:mm")}`
		: format(now, "yyyy-MM-dd'T'HH:mm");
}

export function NewMealEditor({
	mealType,
	date,
	repeatOf,
	onDone,
}: {
	mealType?: MealType;
	date?: string;
	/** Id de una entrada a repetir: copia su contenido (sin fotos ni hora). */
	repeatOf?: string;
	onDone: () => void;
}) {
	const createMeal = useCreateMeal();
	const t = useT();
	const { data: source, isLoading } = useMeal(repeatOf ?? "");
	if (repeatOf && isLoading) {
		return <p className="text-muted-foreground">{t.common.loading}</p>;
	}
	const prefill: Partial<MealFormValues> = source
		? repeatValues(source, mealType)
		: {};

	return (
		<MealForm
			initialValues={{
				entry_type: "meal",
				description: "",
				meal_type: mealType ?? suggestMealType(),
				water_ml: 250,
				finished: true,
				unfinished_note: "",
				eaten_at: initialEatenAt(date),
				photo_url: "",
				photo_key: "",
				photos: [],
				...EMPTY_MEAL_CONTEXT,
				...prefill,
			}}
			showTemplates
			formId={NEW_MEAL_FORM_ID}
			externalSubmitOnMobile
			onSubmit={async (values) => {
				const result = await createMeal.mutateAsync(values);
				if ("queued" in result) {
					toast(t.meal.offlineSaved);
				}
				onDone();
			}}
		/>
	);
}

export const NEW_MEAL_FORM_ID = "new-meal-form";

export const EDIT_MEAL_FORM_ID = "edit-meal-form";

export function EditMealEditor({
	mealId,
	onDone,
	externalSubmitOnMobile = false,
}: {
	mealId: string;
	onDone: () => void;
	/** En móvil se guarda con el botón central de la barra de navegación. */
	externalSubmitOnMobile?: boolean;
}) {
	const { data: meal, isLoading, isError } = useMeal(mealId);
	const updateMeal = useUpdateMeal();
	const t = useT();

	if (isLoading) {
		return <p className="text-muted-foreground">{t.common.loading}</p>;
	}
	if (isError || !meal) {
		return <p className="text-destructive">{t.meal.loadError}</p>;
	}

	const photos = meal.photos?.length
		? meal.photos
		: meal.photo_url
			? [{ url: meal.photo_url, key: meal.photo_key }]
			: [];

	return (
		<MealForm
			initialValues={{
				entry_type: normalizeEntryType(meal.entry_type),
				description: meal.description,
				meal_type: meal.meal_type,
				water_ml: meal.water_ml ?? 250,
				finished: !meal.unfinished,
				unfinished_note: meal.unfinished_note ?? "",
				eaten_at: format(new Date(meal.eaten_at), "yyyy-MM-dd'T'HH:mm"),
				photo_url: meal.photo_url,
				photo_key: meal.photo_key,
				photos,
				hunger_before: meal.hunger_before ?? 0,
				fullness_after: meal.fullness_after ?? 0,
				mood: meal.mood ?? "",
				place: meal.place ?? "",
				company: meal.company ?? "",
				tags: normalizeTags(meal.tags),
			}}
			isEdit
			formId={externalSubmitOnMobile ? EDIT_MEAL_FORM_ID : undefined}
			externalSubmitOnMobile={externalSubmitOnMobile}
			onSubmit={async (values) => {
				await updateMeal.mutateAsync({ id: meal.id, data: values });
				onDone();
			}}
		/>
	);
}

/** Valores para repetir una entrada: mismo contenido, sin fotos y con hora actual. */
export function repeatValues(
	meal: Meal,
	mealType?: MealType,
): Partial<MealFormValues> {
	return {
		entry_type: normalizeEntryType(meal.entry_type),
		description: meal.description,
		meal_type: mealType ?? meal.meal_type,
		water_ml: meal.water_ml || 250,
		place: meal.place ?? "",
		company: meal.company ?? "",
		tags: normalizeTags(meal.tags),
	};
}
