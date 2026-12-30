import { subDays } from "date-fns";
import { Cookie, Droplets, Flame } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { QuickWater } from "#/components/quick-water";
import { WaterGoalProgress } from "#/components/water-goal-progress";
import { useT } from "#/lib/i18n";
import { useStreakMeals } from "#/lib/queries";
import { getStreaks } from "#/lib/streaks";

const INITIAL_DAYS = 366;

/** Agua de hoy con su botón, y debajo una línea con la racha y los extras. */
export function DaySummary({
	today,
	waterMl,
	waterGoalMl,
	weekExtras,
}: {
	today: Date;
	waterMl: number;
	waterGoalMl: number | null;
	weekExtras: number;
}) {
	const [days, setDays] = useState(INITIAL_DAYS);
	const { data: meals, isLoading } = useStreakMeals(today, days);
	const t = useT();
	const streaks = getStreaks({
		meals: meals ?? [],
		today,
		from: subDays(today, days - 1),
		waterGoalMl,
	});
	// La racha llega al principio de lo cargado: puede venir de más atrás.
	const current = Math.max(streaks.logging, streaks.water ?? 0);
	useEffect(() => {
		if (current >= days - 1) setDays(days * 2);
	}, [current, days]);

	const facts = [
		streaks.logging > 0 && (
			<Fact key="logging" icon={<Flame className="size-4" />}>
				{t.streaks.loggingDays(streaks.logging)}
				{streaks.bestLogging > streaks.logging && (
					<span className="ml-2 text-muted-foreground">
						{t.streaks.best(streaks.bestLogging)}
					</span>
				)}
			</Fact>
		),
		streaks.water !== null && streaks.water > 0 && (
			<Fact key="water" icon={<Droplets className="size-4" />}>
				{t.streaks.waterDays(streaks.water)}
			</Fact>
		),
		weekExtras > 0 && (
			<Fact key="extras" icon={<Cookie className="size-4" />}>
				{t.extras.count(weekExtras)}
				<span className="ml-2 text-muted-foreground">
					{t.extras.thisPeriod("week")}
				</span>
			</Fact>
		),
	].filter(Boolean);

	return (
		<WaterGoalProgress
			waterMl={waterMl}
			goalMl={waterGoalMl}
			action={<QuickWater />}
		>
			{isLoading ? (
				<div className="border-t pt-3" aria-hidden="true">
					<div className="flex h-5 animate-pulse items-center">
						<div className="h-3 w-40 rounded-full bg-muted" />
					</div>
				</div>
			) : (
				facts.length > 0 && (
					<ul className="flex flex-col gap-1.5 border-t pt-3 text-sm">
						{facts}
					</ul>
				)
			)}
		</WaterGoalProgress>
	);
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
	return (
		<li className="flex items-center gap-1.5">
			<span className="text-muted-foreground">{icon}</span>
			<span>{children}</span>
		</li>
	);
}
