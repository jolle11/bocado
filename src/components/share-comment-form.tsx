import { MessageCirclePlus } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import { addSharedComment, type PublicComment } from "#/lib/share-fn";

const AUTHOR_KEY = "bocado:comment-author";

function readAuthor() {
	try {
		return localStorage.getItem(AUTHOR_KEY) ?? "";
	} catch {
		return "";
	}
}

/** Formulario del nutricionista para comentar una comida o un día. */
export function ShareCommentForm({
	token,
	day,
	meal,
	label,
	onAdded,
}: {
	token: string;
	day: string;
	meal?: string;
	label: string;
	onAdded: (comment: PublicComment) => void;
}) {
	const [open, setOpen] = useState(false);
	const [author, setAuthor] = useState("");
	const [body, setBody] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [sending, setSending] = useState(false);

	if (!open) {
		return (
			<button
				type="button"
				onClick={() => {
					setAuthor(readAuthor());
					setOpen(true);
				}}
				className="flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-muted-foreground text-xs hover:bg-accent hover:text-foreground print:hidden"
			>
				<MessageCirclePlus className="size-3.5" />
				{label}
			</button>
		);
	}

	return (
		<form
			className="grid gap-2 rounded-xl border bg-card p-3 print:hidden"
			onSubmit={async (event) => {
				event.preventDefault();
				setSending(true);
				setError(null);
				try {
					const result = await addSharedComment({
						data: { token, day, meal, author: author.trim(), body },
					});
					if (!result.ok) {
						setError(result.error);
						return;
					}
					try {
						localStorage.setItem(AUTHOR_KEY, author.trim());
					} catch {}
					onAdded(result.comment);
					setBody("");
					setOpen(false);
				} catch {
					setError("No se pudo enviar. Inténtalo de nuevo.");
				} finally {
					setSending(false);
				}
			}}
		>
			<Input
				aria-label="Tu nombre"
				placeholder="Tu nombre (opcional)"
				maxLength={80}
				value={author}
				onChange={(event) => setAuthor(event.target.value)}
			/>
			<Textarea
				aria-label="Comentario"
				placeholder="Escribe un comentario para tu paciente…"
				rows={3}
				maxLength={2000}
				required
				autoFocus
				value={body}
				onChange={(event) => setBody(event.target.value)}
			/>
			{error && <p className="text-destructive text-xs">{error}</p>}
			<div className="flex justify-end gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => setOpen(false)}
				>
					Cancelar
				</Button>
				<Button type="submit" size="sm" disabled={sending || !body.trim()}>
					{sending ? "Enviando…" : "Enviar"}
				</Button>
			</div>
		</form>
	);
}
