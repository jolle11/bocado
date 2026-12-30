import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { Hash, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DiaryHeader } from "#/components/diary-tabs";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import { MealListSkeleton } from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { useDateLocale, useT } from "#/lib/i18n";
import { useDeleteMeal, useKnownTags, useMealHistory } from "#/lib/queries";
import type { Meal } from "#/lib/types";
import { useToday } from "#/lib/use-today";

export const Route = createFileRoute("/_app/history")({
	validateSearch: (
		search: Record<string, unknown>,
	): { q?: string; tag?: string } => ({
		q:
			typeof search.q === "string" && search.q
				? search.q.slice(0, 100)
				: undefined,
		tag:
			typeof search.tag === "string" && search.tag
				? search.tag.slice(0, 30)
				: undefined,
	}),
	component: HistoryPage,
});

function useDebounced<T>(value: T, ms = 300) {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timer = window.setTimeout(() => setDebounced(value), ms);
		return () => window.clearTimeout(timer);
	}, [value, ms]);
	return debounced;
}

/** Días del más reciente al más antiguo y, dentro de cada uno, por hora. */
export function groupByDay(meals: Meal[]) {
	const groups = new Map<string, Meal[]>();
	for (const meal of meals) {
		const day = format(new Date(meal.eaten_at), "yyyy-MM-dd");
		const list = groups.get(day) ?? [];
		list.push(meal);
		groups.set(day, list);
	}
	for (const list of groups.values()) {
		list.sort((a, b) => Date.parse(a.eaten_at) - Date.parse(b.eaten_at));
	}
	return [...groups.entries()];
}

function HistoryPage() {
	const { q = "", tag = "" } = Route.useSearch();
	const navigate = useNavigate({ from: "/history" });
	const [text, setText] = useState(q);
	const search = useDebounced(text);
	const { data: knownTags } = useKnownTags(useToday());
	const tags = (knownTags ?? []).slice(0, 12);
	const filtering = Boolean(search.trim() || tag);
	const t = useT();
	const locale = useDateLocale();

	useEffect(() => {
		navigate({
			search: (prev) => ({ ...prev, q: search.trim() || undefined }),
			replace: true,
		});
	}, [search, navigate]);

	const {
		data,
		isLoading,
		isError,
		refetch,
		hasNextPage,
		fetchNextPage,
		isFetchingNextPage,
	} = useMealHistory({ search, tag });
	const failed = isError && !data;
	const deleteMeal = useDeleteMeal();
	const setTag = (next: string) =>
		navigate({
			search: (prev) => ({ ...prev, tag: next || undefined }),
			replace: true,
		});
	const meals = data?.pages.flatMap((page) => page.items) ?? [];

	return (
		<div className="flex flex-col gap-6">
			<DiaryHeader />

			<div className="flex flex-col gap-3">
				<div className="relative">
					<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						type="search"
						aria-label={t.diary.searchLabel}
						placeholder={t.diary.searchPlaceholder}
						className="pl-9 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
						value={text}
						onChange={(event) => setText(event.target.value)}
					/>
					{text && (
						<button
							type="button"
							aria-label={t.diary.clearSearch}
							onClick={() => setText("")}
							className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
						>
							<X className="size-4" />
						</button>
					)}
				</div>
				{(tags.length > 0 || tag) && (
					<div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
						{tag && !tags.includes(tag) && (
							<TagChip tag={tag} active onClick={() => setTag("")} />
						)}
						{tags.map((item) => (
							<TagChip
								key={item}
								tag={item}
								active={item === tag}
								onClick={() => setTag(item === tag ? "" : item)}
							/>
						))}
					</div>
				)}
			</div>

			{isLoading && <MealListSkeleton count={4} />}

			{failed && <QueryError onRetry={() => refetch()} />}

			{!isLoading && !failed && meals.length === 0 && (
				<p className="text-muted-foreground">
					{filtering ? t.diary.noResults : t.diary.noMealsYet}
				</p>
			)}

			{groupByDay(meals).map(([day, dayMeals]) => (
				<section
					key={day}
					className="flex flex-col gap-3 md:grid md:grid-cols-[10rem_minmax(0,1fr)] md:gap-6"
				>
					<h2 className="font-bold text-lg leading-tight first-letter:uppercase md:sticky md:top-0 md:pt-1">
						{format(new Date(`${day}T00:00`), t.dates.dayLong, { locale })}
					</h2>
					<div className="grid items-start gap-3 xl:grid-cols-2">
						{dayMeals.map((meal) => (
							<MealCard
								key={meal.id}
								meal={meal}
								onDelete={(id) => deleteMeal.mutate(id)}
							/>
						))}
					</div>
				</section>
			))}

			{hasNextPage && (
				<Button
					type="button"
					variant="outline"
					className="md:self-center md:px-10"
					disabled={isFetchingNextPage}
					onClick={() => fetchNextPage()}
				>
					{isFetchingNextPage ? t.common.loading : t.common.loadMore}
				</Button>
			)}
		</div>
	);
}

function TagChip({
	tag,
	active,
	onClick,
}: {
	tag: string;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onClick}
			className={`flex shrink-0 items-center gap-0.5 rounded-full border px-2.5 py-1 text-xs ${
				active
					? "border-primary bg-primary text-primary-foreground"
					: "text-muted-foreground hover:bg-accent"
			}`}
		>
			<Hash className="size-3" />
			{tag}
			{active && <X className="ml-0.5 size-3" />}
		</button>
	);
}
