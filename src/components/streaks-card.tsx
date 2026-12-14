import { subDays } from "date-fns";
import { Droplets, Flame } from "lucide-react";
import { useWaterGoalPreference } from "#/lib/preferences";
import { useRecentMeals } from "#/lib/queries";
import { getStreaks } from "#/lib/streaks";

const WINDOW_DAYS = 120;

export function StreaksCard({ today }: { today: Date }) {
	const { data: meals, isLoading } = useRecentMeals(today, WINDOW_DAYS);
	const { waterGoal } = useWaterGoalPreference();
	if (isLoading || !meals) return null;

	const streaks = getStreaks({
		meals,
		today,
		from: subDays(today, WINDOW_DAYS - 1),
		waterGoalMl: waterGoal.enabled ? waterGoal.ml : null,
	});
	if (streaks.bestLogging === 0) return null;

	return (
		<section
			aria-label="Rachas"
			className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-4 shadow-sm"
		>
			<Streak
				icon={<Flame className="size-5" />}
				tone="bg-orange-500/10 text-orange-600"
				value={streaks.logging}
				label="días registrando"
				best={streaks.bestLogging}
			/>
			{streaks.water !== null ? (
				<Streak
					icon={<Droplets className="size-5" />}
					tone="bg-sky-500/10 text-sky-600"
					value={streaks.water}
					label="días con agua"
					best={streaks.bestWater ?? 0}
				/>
			) : (
				<p className="self-center text-muted-foreground text-xs">
					Activa un objetivo de agua en Ajustes para ver tu racha.
				</p>
			)}
		</section>
	);
}

function Streak({
	icon,
	tone,
	value,
	label,
	best,
}: {
	icon: React.ReactNode;
	tone: string;
	value: number;
	label: string;
	best: number;
}) {
	return (
		<div className="flex items-center gap-3">
			<div
				className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
			>
				{icon}
			</div>
			<div className="min-w-0">
				<p className="font-semibold text-lg leading-tight">
					{value}{" "}
					<span className="font-normal text-muted-foreground text-xs">
						{label}
					</span>
				</p>
				<p className="text-muted-foreground text-xs">Mejor: {best}</p>
			</div>
		</div>
	);
}
