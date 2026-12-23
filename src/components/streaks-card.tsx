import { subDays } from "date-fns";
import { Droplets, Flame } from "lucide-react";
import { useT } from "#/lib/i18n";
import { useWaterGoalPreference } from "#/lib/preferences";
import { useRecentMeals } from "#/lib/queries";
import { getStreaks } from "#/lib/streaks";

const WINDOW_DAYS = 120;

export function StreaksCard({ today }: { today: Date }) {
	const { data: meals, isLoading } = useRecentMeals(today, WINDOW_DAYS);
	const { waterGoal } = useWaterGoalPreference();
	const t = useT();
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
			aria-label={t.streaks.label}
			className="grid grid-cols-2 gap-3 rounded-3xl border bg-card p-5"
		>
			<Streak
				icon={<Flame className="size-5" />}
				tone="bg-orange-500/12 text-orange-700 dark:text-orange-300"
				value={streaks.logging}
				label={t.streaks.logging}
				best={streaks.bestLogging}
			/>
			{streaks.water !== null ? (
				<Streak
					icon={<Droplets className="size-5" />}
					tone="bg-sky-500/12 text-sky-700 dark:text-sky-300"
					value={streaks.water}
					label={t.streaks.water}
					best={streaks.bestWater ?? 0}
				/>
			) : (
				<p className="self-center text-muted-foreground text-xs">
					{t.streaks.enableWaterGoal}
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
	const t = useT();
	return (
		<div className="flex items-center gap-3">
			<div
				className={`flex size-11 shrink-0 items-center justify-center rounded-full ${tone}`}
			>
				{icon}
			</div>
			<div className="min-w-0">
				<p className="font-bold font-display text-2xl leading-tight">
					{value}
					<span className="block font-medium font-sans text-xs tracking-normal">
						{label}
					</span>
				</p>
				<p className="text-muted-foreground text-xs">{t.streaks.best(best)}</p>
			</div>
		</div>
	);
}
