import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { MessageCircle, Reply, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ConfirmDelete } from "#/components/confirm-delete";
import { MealCard } from "#/components/meal-card";
import { QueryError } from "#/components/query-error";
import {
	CommentSkeleton,
	Loading,
	MealCardSkeleton,
} from "#/components/skeletons";
import { Button } from "#/components/ui/button";
import { Textarea } from "#/components/ui/textarea";
import { commentThreads } from "#/lib/comment-threads";
import { useDateLocale, useT } from "#/lib/i18n";
import {
	useDeleteComment,
	useMarkCommentsRead,
	useMeal,
	useReplyToComment,
	useShareComments,
} from "#/lib/queries";
import type { ShareComment } from "#/lib/types";

export const Route = createFileRoute("/_app/comments")({
	component: CommentsPage,
});

function CommentsPage() {
	const { data: comments, isLoading, isError, refetch } = useShareComments();
	const failed = isError && !comments;
	const markRead = useMarkCommentsRead();
	const deleteComment = useDeleteComment();
	const t = useT();
	const threads = commentThreads(comments ?? []);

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
		<div className="flex flex-col gap-6">
			<header className="pt-2">
				<h1 className="font-bold text-3xl lg:text-4xl">{t.comments.title}</h1>
				<p className="text-muted-foreground text-sm">{t.comments.subtitle}</p>
			</header>

			{isLoading && (
				<Loading className="flex flex-col gap-4">
					<CommentSkeleton />
					<CommentSkeleton />
				</Loading>
			)}

			{failed && <QueryError onRetry={() => refetch()} />}

			{!isLoading && !failed && (comments?.length ?? 0) === 0 && (
				<div className="flex flex-col items-center gap-2 rounded-3xl border border-input border-dashed py-14 text-center">
					<MessageCircle className="size-6 text-muted-foreground" />
					<p className="text-muted-foreground text-sm">{t.comments.empty}</p>
				</div>
			)}

			<ul className="flex flex-col gap-4">
				{threads.map(({ comment, replies }) => (
					<CommentItem
						key={comment.id}
						comment={comment}
						replies={replies}
						onDelete={(ids) => deleteComment.mutate(ids)}
					/>
				))}
			</ul>
		</div>
	);
}

function CommentItem({
	comment,
	replies,
	onDelete,
}: {
	comment: ShareComment;
	replies: ShareComment[];
	onDelete: (ids: string[]) => void;
}) {
	const { data: meal, isLoading, isError } = useMeal(comment.meal);
	const [y, m, d] = comment.day.split("-").map(Number);
	const t = useT();
	const locale = useDateLocale();
	// Borrar un comentario no se puede deshacer: antes se pregunta.
	const [confirming, setConfirming] = useState<string | null>(null);
	const confirmDelete = (ids: string[]) => (
		<ConfirmDelete
			question={t.comments.deleteConfirm}
			confirmLabel={t.common.delete}
			onCancel={() => setConfirming(null)}
			onConfirm={() => {
				setConfirming(null);
				onDelete(ids);
			}}
		/>
	);

	return (
		<li className="flex flex-col gap-3 rounded-3xl border bg-card p-5">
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
							<span className="rounded-full bg-primary px-1.5 py-0.5 font-semibold text-xs text-primary-foreground">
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
					onClick={() => setConfirming(comment.id)}
				>
					<Trash2 className="size-4" />
				</Button>
			</div>
			{confirming === comment.id &&
				confirmDelete([...replies.map((reply) => reply.id), comment.id])}
			{comment.meal && meal && (
				<div className="ml-12">
					<MealCard meal={meal} comments={[]} />
				</div>
			)}
			{comment.meal && isLoading && (
				<Loading className="ml-12 block">
					<MealCardSkeleton />
				</Loading>
			)}
			{comment.meal && isError && (
				<p className="ml-12 text-muted-foreground text-xs">
					{t.comments.mealGone}
				</p>
			)}
			{replies.map((reply) => (
				<div
					key={reply.id}
					className="ml-12 flex flex-col gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm"
				>
					<div className="flex items-start gap-2">
						<div className="min-w-0 flex-1">
							<p className="text-xs">
								<span className="font-medium">{reply.author_name}</span>{" "}
								<span className="text-muted-foreground">
									{format(new Date(reply.created), t.dates.dateTimeShort, {
										locale,
									})}
								</span>
							</p>
							<p className="mt-1 whitespace-pre-wrap break-words">
								{reply.body}
							</p>
						</div>
						<button
							type="button"
							aria-label={t.comments.delete}
							className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-destructive"
							onClick={() => setConfirming(reply.id)}
						>
							<Trash2 className="size-3.5" />
						</button>
					</div>
					{confirming === reply.id && confirmDelete([reply.id])}
				</div>
			))}
			{/* Sin enlace el nutricionista ya no podría leer la respuesta. */}
			{comment.share_link && !comment.from_owner && (
				<ReplyForm comment={comment} />
			)}
		</li>
	);
}

function ReplyForm({ comment }: { comment: ShareComment }) {
	const reply = useReplyToComment();
	const [open, setOpen] = useState(false);
	const [body, setBody] = useState("");
	const t = useT();

	if (!open) {
		return (
			<button
				type="button"
				className="ml-12 flex items-center gap-1.5 self-start rounded-md py-1 font-medium text-primary text-sm hover:underline"
				onClick={() => setOpen(true)}
			>
				<Reply className="size-4" /> {t.comments.reply}
			</button>
		);
	}
	return (
		<form
			className="ml-12 grid gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				if (!body.trim() || reply.isPending) return;
				reply.mutate(
					{ to: comment, body },
					{
						onSuccess: () => {
							setBody("");
							setOpen(false);
						},
					},
				);
			}}
		>
			<Textarea
				aria-label={t.comments.reply}
				placeholder={t.comments.replyPlaceholder}
				rows={3}
				maxLength={2000}
				required
				autoFocus
				value={body}
				onChange={(event) => setBody(event.target.value)}
			/>
			<div className="flex justify-end gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => setOpen(false)}
				>
					{t.common.cancel}
				</Button>
				<Button
					type="submit"
					size="sm"
					disabled={reply.isPending || !body.trim()}
				>
					{reply.isPending ? t.common.sending : t.common.send}
				</Button>
			</div>
		</form>
	);
}
