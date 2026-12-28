import { createFileRoute } from "@tanstack/react-router";
import { endOfWeek, isAfter, startOfWeek } from "date-fns";
import { useState } from "react";
import { QueryError } from "#/components/query-error";
import { ReportControls, ReportDays } from "#/components/report-view";
import { MealListSkeleton } from "#/components/skeletons";
import { useAuth } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { useMealsInRange, useShareComments } from "#/lib/queries";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/report")({
	component: ReportPage,
});

function ReportPage() {
	const today = useToday();
	const { user } = useAuth();
	const t = useT();
	const [range, setRange] = useState(() => ({
		from: startOfWeek(today, { weekStartsOn: 1 }),
		to: endOfWeek(today, { weekStartsOn: 1 }),
	}));
	const to = isAfter(range.to, today) ? today : range.to;
	const {
		data: meals,
		isLoading,
		isError,
		refetch,
	} = useMealsInRange(range.from, to);
	const { data: comments } = useShareComments();

	return (
		<div className="flex flex-col gap-6 lg:mx-auto lg:w-full lg:max-w-3xl">
			<header className="pt-2">
				<h1 className="font-bold text-3xl lg:text-4xl print:text-xl">
					{t.report.title(user?.name ?? "")}
				</h1>
				<p className="text-muted-foreground text-sm print:hidden">
					{t.report.hint}
				</p>
			</header>
			<ReportControls
				from={range.from}
				to={range.to}
				max={today}
				onChange={setRange}
			/>
			{isError && !meals ? (
				<QueryError onRetry={() => refetch()} />
			) : isLoading ? (
				<MealListSkeleton count={4} />
			) : (
				<ReportDays
					meals={meals ?? []}
					comments={comments ?? []}
					from={range.from}
					to={to}
				/>
			)}
		</div>
	);
}
