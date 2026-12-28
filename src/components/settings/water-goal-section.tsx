import { QuickWaterAmount } from "#/components/quick-water";
import { SettingsRow } from "#/components/settings/settings-group";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Switch } from "#/components/ui/switch";
import { useLanguage, useT } from "#/lib/i18n";
import {
	useWaterGoalPreference,
	WATER_GOAL_MAX_ML,
	WATER_GOAL_MIN_ML,
} from "#/lib/preferences";

const PRESETS = [1500, 2000, 2500, 3000];

export function WaterGoalSection() {
	const { waterGoal, setWaterGoal } = useWaterGoalPreference();
	const t = useT();
	const language = useLanguage();

	return (
		<SettingsRow
			id="agua"
			title={t.settings.waterTitle}
			titleId="water-title"
			action={
				<Switch
					aria-labelledby="water-title"
					checked={waterGoal.enabled}
					onCheckedChange={(enabled) => setWaterGoal({ ...waterGoal, enabled })}
				/>
			}
		>
			{waterGoal.enabled && (
				<div className="flex flex-col gap-2 rounded-xl border p-3">
					<div className="grid grid-cols-4 gap-2">
						{PRESETS.map((ml) => (
							<button
								key={ml}
								type="button"
								onClick={() => setWaterGoal({ ...waterGoal, ml })}
								className={`rounded-lg border px-2 py-1.5 text-sm ${
									waterGoal.ml === ml
										? "border-primary bg-primary/10 font-medium text-primary"
										: "text-muted-foreground"
								}`}
							>
								{(ml / 1000).toLocaleString(language)} L
							</button>
						))}
					</div>
					<div className="flex items-center gap-2">
						<Label htmlFor="water-goal-ml" className="shrink-0">
							{t.settings.waterOther}
						</Label>
						<Input
							id="water-goal-ml"
							type="number"
							inputMode="numeric"
							min={WATER_GOAL_MIN_ML}
							max={WATER_GOAL_MAX_ML}
							step={50}
							defaultValue={waterGoal.ml}
							key={waterGoal.ml}
							onBlur={(event) => {
								const ml = Number(event.target.value);
								if (Number.isFinite(ml) && ml > 0)
									setWaterGoal({ ...waterGoal, ml });
							}}
						/>
					</div>
				</div>
			)}
			<QuickWaterAmount id="settings-quick-water" />
		</SettingsRow>
	);
}
