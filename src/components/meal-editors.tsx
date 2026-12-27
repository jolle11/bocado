import { format } from "date-fns";
import { useState } from "react";
import { MealForm } from "#/components/meal-form/meal-form";
import { draftKey } from "#/lib/drafts";
import { useT } from "#/lib/i18n";
import { pb } from "#/lib/pocketbase";
import {
	useCreateMeal,
	useFreshMeal,
	useMeal,
	useUpdateMeal,
} from "#/lib/queries";
import { toast } from "#/lib/toast";
import {
	EMPTY_MEAL_CONTEXT,
	type Meal,
	type MealForm as MealFormValues,
	type MealType,
	mealPhotos,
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
	onUnsavedPhotos,
}: {
	mealType?: MealType;
	date?: string;
	/** Id de una entrada a repetir: copia su contenido (sin fotos ni hora). */
	repeatOf?: string;
	onDone: () => void;
	onUnsavedPhotos?: (unsaved: boolean) => void;
}) {
	const createMeal = useCreateMeal();
	const t = useT();
	const { data: source, isError, fetchStatus } = useMeal(repeatOf ?? "");
	if (repeatOf && !source) {
		return isError || fetchStatus === "paused" ? (
			<p className="text-destructive">{t.meal.loadError}</p>
		) : (
			<p className="text-muted-foreground">{t.common.loading}</p>
		);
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
			draft={
				repeatOf
					? undefined
					: {
							key: draftKey(pb.authStore.record?.id ?? ""),
							overrides: {
								...(mealType
									? { entry_type: "meal" as const, meal_type: mealType }
									: {}),
								...(date ? { eaten_at: initialEatenAt(date) } : {}),
							},
						}
			}
			onUnsavedPhotos={onUnsavedPhotos}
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
	onUnsavedPhotos,
}: {
	mealId: string;
	onDone: () => void;
	/** En móvil se guarda con el botón central de la barra de navegación. */
	externalSubmitOnMobile?: boolean;
	onUnsavedPhotos?: (unsaved: boolean) => void;
}) {
	const { meal: fresh, isOffline, isError } = useFreshMeal(mealId);
	// Se edita la versión que se abrió aunque después lleguen cambios: al guardar
	// se comprueba que siga siendo la misma.
	const [meal, setMeal] = useState<Meal>();
	if (fresh && !meal) setMeal(fresh);
	const updateMeal = useUpdateMeal();
	const t = useT();

	if (!meal) {
		if (isOffline) return <p role="alert">{t.meal.editOffline}</p>;
		return isError ? (
			<p className="text-destructive">{t.meal.loadError}</p>
		) : (
			<p className="text-muted-foreground">{t.common.loading}</p>
		);
	}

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
				photos: mealPhotos(meal),
				hunger_before: meal.hunger_before ?? 0,
				fullness_after: meal.fullness_after ?? 0,
				mood: meal.mood ?? "",
				place: meal.place ?? "",
				company: meal.company ?? "",
				tags: normalizeTags(meal.tags),
			}}
			isEdit
			draft={{
				key: draftKey(pb.authStore.record?.id ?? "", meal.id),
				version: meal.updated,
			}}
			onUnsavedPhotos={onUnsavedPhotos}
			formId={externalSubmitOnMobile ? EDIT_MEAL_FORM_ID : undefined}
			externalSubmitOnMobile={externalSubmitOnMobile}
			onSubmit={async (values) => {
				await updateMeal.mutateAsync({
					id: meal.id,
					data: values,
					expectedUpdated: meal.updated,
				});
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
