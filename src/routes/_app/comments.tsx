import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MessageCircle, Trash2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { MealCard } from "#/components/meal-card";
import { Button } from "#/components/ui/button";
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
				<h1 className="font-semibold text-2xl lg:text-3xl">Comentarios</h1>
				<p className="text-muted-foreground text-sm">
					Lo que tu nutricionista te ha dejado desde el enlace compartido.
				</p>
			</header>

			{isLoading && <p className="text-muted-foreground text-sm">Cargando…</p>}

			{!isLoading && (comments?.length ?? 0) === 0 && (
				<div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-14 text-center">
					<MessageCircle className="size-6 text-muted-foreground" />
					<p className="text-muted-foreground text-sm">
						Aún no tienes comentarios. Comparte tu diario desde Ajustes y tu
						nutricionista podrá comentarlo.
					</p>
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

	return (
		<li
			className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm ${
				comment.read ? "" : "border-primary/40"
			}`}
		>
			<div className="flex items-start gap-3">
				<div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
					<MessageCircle className="size-4" />
				</div>
				<div className="min-w-0 flex-1">
					<p className="flex flex-wrap items-center gap-x-2 text-sm">
						<span className="font-medium">
							{comment.author_name || "Nutricionista"}
						</span>
						<span className="text-muted-foreground text-xs">
							{format(new Date(comment.created), "d MMM yyyy, HH:mm", {
								locale: es,
							})}
						</span>
						{!comment.read && (
							<span className="rounded-full bg-primary px-1.5 py-0.5 font-semibold text-[10px] text-primary-foreground">
								Nuevo
							</span>
						)}
					</p>
					<p className="text-muted-foreground text-xs capitalize">
						{comment.meal ? "Sobre una comida del " : "Sobre el día "}
						{format(new Date(y, m - 1, d), "EEEE d 'de' MMMM", {
							locale: es,
						})}
					</p>
					<p className="mt-2 whitespace-pre-wrap break-words text-sm">
						{comment.body}
					</p>
				</div>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Borrar comentario"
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
					La comida ya no existe.
				</p>
			)}
		</li>
	);
}
