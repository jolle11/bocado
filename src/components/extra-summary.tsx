import { Sparkles } from "lucide-react";
import type { ExtraStats } from "#/lib/extra-stats";
import { useT } from "#/lib/i18n";

export function ExtraSummary({
	stats,
	period,
	isLoading = false,
}: {
	stats: ExtraStats;
	period: "week" | "month";
	isLoading?: boolean;
}) {
	const t = useT();
	if (isLoading) {
		return (
			<div className="h-[104px] animate-pulse rounded-xl border bg-muted/40" />
		);
	}

	return (
		<section
			className="rounded-xl border bg-card p-4 shadow-sm"
			aria-label={t.extras.summaryLabel(period)}
		>
			<div className="flex items-center gap-3">
				<div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
					<Sparkles className="size-5" />
				</div>
				<div>
					<p className="font-semibold text-lg">
						{t.extras.count(stats.extras)}
					</p>
					<p className="text-muted-foreground text-xs">
						{t.extras.thisPeriod(period)}
					</p>
				</div>
			</div>
			<div className="mt-4 grid grid-cols-2 gap-3 border-border border-t pt-3 text-sm">
				<p>
					<span className="font-medium">{stats.daysWithoutExtras}</span>
					<span className="text-muted-foreground">
						{" "}
						{t.extras.daysWithout(stats.totalDays)}
					</span>
				</p>
				<p className="text-right text-muted-foreground">
					{stats.difference === 0
						? t.extras.sameAsPrevious(period)
						: t.extras.comparedToPrevious(
								Math.abs(stats.difference),
								stats.difference < 0,
								period,
							)}
				</p>
			</div>
		</section>
	);
}
