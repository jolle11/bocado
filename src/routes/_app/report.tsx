import { createFileRoute } from "@tanstack/react-router";
import { endOfWeek, isAfter, startOfWeek } from "date-fns";
import { QueryError } from "#/components/query-error";
import { ReportControls, ReportDays } from "#/components/report-view";
import { MealListSkeleton } from "#/components/skeletons";
import { useAuth } from "#/lib/auth";
import { parseDayParam, toDayParam, validDayParam } from "#/lib/day-param";
import { useT } from "#/lib/i18n";
import { useMealsInRange, useShareComments } from "#/lib/queries";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/report")({
	validateSearch: (
		search: Record<string, unknown>,
	): { from?: string; to?: string } => ({
		from: validDayParam(search.from),
		to: validDayParam(search.to),
	}),
	component: ReportPage,
});

function ReportPage() {
	const today = useToday();
	const { user } = useAuth();
	const t = useT();
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const range = {
		from: search.from
			? parseDayParam(search.from)
			: startOfWeek(today, { weekStartsOn: 1 }),
		to: search.to
			? parseDayParam(search.to)
			: endOfWeek(today, { weekStartsOn: 1 }),
	};
	const to = isAfter(range.to, today) ? today : range.to;
	const {
		data: meals,
		isLoading,
		isError,
		refetch,
	} = useMealsInRange(range.from, to);
	const { data: comments } = useShareComments();

	return (
		<div className="flex flex-col gap-6">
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
				onChange={({ from, to }) =>
					navigate({
						search: (prev) => ({
							...prev,
							from: toDayParam(from),
							to: toDayParam(to),
						}),
						replace: true,
						resetScroll: false,
					})
				}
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
