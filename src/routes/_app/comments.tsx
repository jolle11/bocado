import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { MessageCircle, Trash2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { MealCard } from "#/components/meal-card";
import { Button } from "#/components/ui/button";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	useDeleteComment,
	useMarkCommentsRead,
	useMeal,
	useShareComments,
} from "#/lib/queries";
import type { ShareComment } from "#/lib/types";

export const Route = createFileRoute("/_app/comments")({
	component: CommentsPage,
});

function CommentsPage() {
	const { data: comments, isLoading } = useShareComments();
	const markRead = useMarkCommentsRead();
	const deleteComment = useDeleteComment();
	const t = useT();

	const unreadIds = useMemo(
		() =>
			(comments ?? [])
				.filter((comment) => !comment.read)
				.map((comment) => comment.id),
		[comments],
	);

	// Al abrir la página se marcan como leídos (siguen mostrando "Nuevo" hasta refrescar).
	// biome-ignore lint/correctness/useExhaustiveDependencies: solo al cambiar la lista de no leídos.
	useEffect(() => {
		if (unreadIds.length > 0 && !markRead.isPending) {
			const timer = window.setTimeout(() => markRead.mutate(unreadIds), 1500);
			return () => window.clearTimeout(timer);
		}
	}, [unreadIds.join(",")]);

	return (
		<div className="flex flex-col gap-6 lg:mx-auto lg:w-full lg:max-w-3xl">
			<header className="pt-2">
				<h1 className="font-bold text-3xl lg:text-4xl">{t.comments.title}</h1>
				<p className="text-muted-foreground text-sm">{t.comments.subtitle}</p>
			</header>

			{isLoading && (
				<p className="text-muted-foreground text-sm">{t.common.loading}</p>
			)}

			{!isLoading && (comments?.length ?? 0) === 0 && (
				<div className="flex flex-col items-center gap-2 rounded-3xl border border-input border-dashed py-14 text-center">
					<MessageCircle className="size-6 text-muted-foreground" />
					<p className="text-muted-foreground text-sm">{t.comments.empty}</p>
				</div>
			)}

			<ul className="flex flex-col gap-4">
				{comments?.map((comment) => (
					<CommentItem
						key={comment.id}
						comment={comment}
						onDelete={() => deleteComment.mutate(comment.id)}
					/>
				))}
			</ul>
		</div>
	);
}

function CommentItem({
	comment,
	onDelete,
}: {
	comment: ShareComment;
	onDelete: () => void;
}) {
	const { data: meal, isError } = useMeal(comment.meal);
	const [y, m, d] = comment.day.split("-").map(Number);
	const t = useT();
	const locale = useDateLocale();

	return (
		<li
			className={`flex flex-col gap-3 rounded-3xl border bg-card p-5 ${
				comment.read ? "" : "border-2 border-brand"
			}`}
		>
			<div className="flex items-start gap-3">
				<div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
					<MessageCircle className="size-4" />
				</div>
				<div className="min-w-0 flex-1">
					<p className="flex flex-wrap items-center gap-x-2 text-sm">
						<span className="font-medium">
							{comment.author_name || t.common.nutritionist}
						</span>
						<span className="text-muted-foreground text-xs">
							{format(new Date(comment.created), t.dates.dateTimeShort, {
								locale,
							})}
						</span>
						{!comment.read && (
							<span className="rounded-full bg-primary px-1.5 py-0.5 font-semibold text-[10px] text-primary-foreground">
								{t.common.new}
							</span>
						)}
					</p>
					<p className="text-muted-foreground text-xs first-letter:uppercase">
						{comment.meal ? t.comments.aboutMeal : t.comments.aboutDay}
						{format(new Date(y, m - 1, d), t.dates.weekdayDayMonth, {
							locale,
						})}
					</p>
					<p className="mt-2 whitespace-pre-wrap break-words text-sm">
						{comment.body}
					</p>
				</div>
				<Button
					variant="ghost"
					size="icon"
					aria-label={t.comments.delete}
					onClick={onDelete}
				>
					<Trash2 className="size-4" />
				</Button>
			</div>
			{comment.meal && meal && (
				<div className="ml-12">
					<MealCard meal={meal} comments={[]} />
				</div>
			)}
			{comment.meal && isError && (
				<p className="ml-12 text-muted-foreground text-xs">
					{t.comments.mealGone}
				</p>
			)}
		</li>
	);
}
