import { Link, useNavigate } from "@tanstack/react-router";
import { Download, FileText, MessageCircle, Trash2, UserX } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { deleteAccount, exportAccountData } from "#/lib/account";
import { toast } from "#/lib/toast";

export function DataSection({ className = "" }: { className?: string }) {
	const [exporting, setExporting] = useState(false);
	return (
		<section
			id="datos"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<FileText className="size-4 text-muted-foreground" />
				<div>
					<h2 className="font-medium">Informes y datos</h2>
					<p className="text-muted-foreground text-sm">
						Imprime tu diario para la consulta o descarga tus datos.
					</p>
				</div>
			</div>
			<div className="flex flex-wrap gap-2">
				<Button variant="outline" asChild>
					<Link to="/report">
						<FileText className="size-4" /> Informe / PDF
					</Link>
				</Button>
				<Button variant="outline" asChild>
					<Link to="/comments">
						<MessageCircle className="size-4" /> Comentarios
					</Link>
				</Button>
				<Button
					variant="outline"
					disabled={exporting}
					onClick={async () => {
						setExporting(true);
						try {
							await exportAccountData();
						} catch {
							toast.error("No se pudieron exportar los datos.");
						} finally {
							setExporting(false);
						}
					}}
				>
					<Download className="size-4" />
					{exporting ? "Exportando…" : "Exportar (JSON)"}
				</Button>
			</div>
		</section>
	);
}

export function DeleteAccountSection({
	className = "",
}: {
	className?: string;
}) {
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [deleting, setDeleting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	return (
		<section
			id="borrar-cuenta"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:border-destructive/30 lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<UserX className="size-4 text-destructive" />
				<div>
					<h2 className="font-medium">Borrar cuenta</h2>
					<p className="text-muted-foreground text-sm">
						Elimina tu cuenta, comidas, fotos, favoritos y enlaces. No se puede
						deshacer.
					</p>
				</div>
			</div>
			{!open ? (
				<Button
					variant="outline"
					className="justify-start text-destructive hover:text-destructive"
					onClick={() => setOpen(true)}
				>
					<Trash2 className="size-4" /> Borrar mi cuenta…
				</Button>
			) : (
				<form
					className="grid gap-3 rounded-xl border border-destructive/30 p-3"
					onSubmit={async (event) => {
						event.preventDefault();
						setDeleting(true);
						setError(null);
						try {
							await deleteAccount(password);
							navigate({ to: "/" });
						} catch {
							setError("Contraseña incorrecta o error de conexión.");
						} finally {
							setDeleting(false);
						}
					}}
				>
					<div className="grid gap-1.5">
						<Label htmlFor="delete-password">Tu contraseña</Label>
						<Input
							id="delete-password"
							type="password"
							autoComplete="current-password"
							required
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="delete-confirm">
							Escribe <strong>BORRAR</strong> para confirmar
						</Label>
						<Input
							id="delete-confirm"
							value={confirm}
							onChange={(event) => setConfirm(event.target.value)}
						/>
					</div>
					{error && <p className="text-destructive text-sm">{error}</p>}
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							onClick={() => {
								setOpen(false);
								setPassword("");
								setConfirm("");
							}}
						>
							Cancelar
						</Button>
						<Button
							type="submit"
							variant="destructive"
							disabled={deleting || confirm !== "BORRAR" || !password}
						>
							{deleting ? "Borrando…" : "Borrar definitivamente"}
						</Button>
					</div>
				</form>
			)}
		</section>
	);
}
