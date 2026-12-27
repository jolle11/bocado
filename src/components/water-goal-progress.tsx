import { Droplets } from "lucide-react";
import type { ReactNode } from "react";
import { formatWater } from "#/components/meal-form/fields";
import { useT } from "#/lib/i18n";

export function WaterGoalProgress({
	waterMl,
	goalMl,
	children,
}: {
	waterMl: number;
	goalMl: number | null;
	/** Acciones bajo el progreso (botón rápido). */
	children?: ReactNode;
}) {
	const progress = goalMl ? Math.min(1, waterMl / goalMl) : 0;
	const reached = goalMl !== null && waterMl >= goalMl;
	const t = useT();

	return (
		<section className="flex flex-col gap-3 rounded-3xl border bg-card p-5">
			<div className="flex items-center gap-3">
				<div className="flex size-11 items-center justify-center rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300">
					<Droplets className="size-5" />
				</div>
				<div className="flex-1">
					<p className="font-bold font-display text-xl leading-tight">
						{formatWater(waterMl)}
						{goalMl !== null && (
							<span className="font-normal text-muted-foreground">
								{" "}
								/ {formatWater(goalMl)}
							</span>
						)}
					</p>
					<p className="text-muted-foreground text-xs">
						{goalMl === null
							? t.water.todayLabel
							: reached
								? t.water.goalReached
								: t.water.remaining(formatWater(goalMl - waterMl))}
					</p>
				</div>
			</div>
			{goalMl !== null && (
				<div
					role="progressbar"
					aria-label={t.water.progressLabel}
					aria-valuemin={0}
					aria-valuemax={goalMl}
					aria-valuenow={waterMl}
					className="h-3 overflow-hidden rounded-full bg-sky-500/15"
				>
					<div
						className="h-full rounded-full bg-sky-500 transition-[width]"
						style={{ width: `${progress * 100}%` }}
					/>
				</div>
			)}
			{children}
		</section>
	);
}
