import { Sparkles } from "lucide-react";
import { ExtraSummarySkeleton } from "#/components/skeletons";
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
		return <ExtraSummarySkeleton />;
	}

	return (
		<section
			className="rounded-3xl border bg-card p-5"
			aria-label={t.extras.summaryLabel(period)}
		>
			<div className="flex items-center gap-3">
				<div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-orange-500/12 text-orange-700 dark:text-orange-300">
					<Sparkles className="size-5" />
				</div>
				<div>
					<p className="font-bold font-display text-xl leading-tight">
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
			{stats.partial && (
				<p className="mt-2 text-muted-foreground text-xs">
					{t.extras.sameDays}
				</p>
			)}
		</section>
	);
}
