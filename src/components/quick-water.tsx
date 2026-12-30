import { format } from "date-fns";
import { Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { formatWater } from "#/components/meal-form/fields";
import { Button } from "#/components/ui/button";
import { ChoiceButtons } from "#/components/ui/choice-buttons";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { useT } from "#/lib/i18n";
import { removeQueuedMeal } from "#/lib/offline-queue";
import {
	QUICK_WATER_MAX_ML,
	QUICK_WATER_MIN_ML,
	useQuickWater,
} from "#/lib/preferences";
import { useCreateMeal, useRemoveEntry } from "#/lib/queries";
import { toast } from "#/lib/toast";
import { EMPTY_MEAL_CONTEXT, type MealForm } from "#/lib/types";

const PRESETS = [200, 250, 330, 500];

function waterEntry(ml: number): MealForm {
	return {
		entry_type: "water",
		description: "",
		meal_type: "snack",
		water_ml: ml,
		finished: true,
		unfinished_note: "",
		eaten_at: format(new Date(), "yyyy-MM-dd'T'HH:mm:ss"),
		photo_url: "",
		photo_key: "",
		photos: [],
		...EMPTY_MEAL_CONTEXT,
	};
}

/** Botón que apunta un vaso de agua con un toque, de la cantidad elegida. */
export function QuickWater() {
	const [ml] = useQuickWater();
	const [customizing, setCustomizing] = useState(false);
	const createMeal = useCreateMeal();
	const removeEntry = useRemoveEntry();
	const t = useT();
	const amount = formatWater(ml);

	function add() {
		createMeal.mutate(waterEntry(ml), {
			onError: () => toast.error(t.common.actionError),
			onSuccess: (result) => {
				const queued = "queued" in result;
				toast(
					queued ? t.meal.offlineSaved : t.water.ofWater(`+${amount}`),
					"success",
					6000,
					{
						label: t.common.undo,
						run: () => {
							// Pudo enviarse entre tanto: si ya no está en la cola, al servidor.
							if (!queued || !removeQueuedMeal(result.id))
								removeEntry.mutate(result.id);
						},
					},
				);
			},
		});
	}

	return (
		<>
			<div className="ml-auto flex items-center gap-1">
				<Button
					type="button"
					variant="outline"
					onClick={add}
					disabled={createMeal.isPending}
					aria-label={t.water.quickAdd(amount)}
				>
					<Plus className="size-4" /> {amount}
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-expanded={customizing}
					aria-label={t.water.quickCustomize}
					title={t.water.quickCustomize}
					onClick={() => setCustomizing(!customizing)}
				>
					<SlidersHorizontal className="size-4" />
				</Button>
			</div>
			{customizing && (
				<div className="basis-full">
					<QuickWaterAmount />
				</div>
			)}
		</>
	);
}

/** Selector de la cantidad del botón rápido (en Hoy y en Ajustes). */
export function QuickWaterAmount({ id = "quick-water-ml" }: { id?: string }) {
	const [ml, setMl] = useQuickWater();
	const t = useT();
	return (
		<fieldset className="flex flex-col gap-2">
			<legend className="mb-2 font-medium text-sm">
				{t.water.quickAmount}
			</legend>
			<ChoiceButtons
				className="grid grid-cols-4 gap-2"
				value={ml}
				onChange={setMl}
				options={PRESETS.map((preset) => ({
					value: preset,
					label: String(preset),
					name: formatWater(preset),
				}))}
			/>
			<div className="flex items-center gap-2">
				<Label htmlFor={id} className="shrink-0">
					{t.settings.waterOther}
				</Label>
				<Input
					id={id}
					type="number"
					inputMode="numeric"
					min={QUICK_WATER_MIN_ML}
					max={QUICK_WATER_MAX_ML}
					step={10}
					defaultValue={ml}
					key={ml}
					onKeyDown={(event) => {
						if (event.key === "Enter") event.currentTarget.blur();
					}}
					onBlur={(event) => {
						const next = Number(event.target.value);
						if (Number.isFinite(next) && next > 0) setMl(next);
						else event.target.value = String(ml);
					}}
				/>
			</div>
		</fieldset>
	);
}
