import { Link, useNavigate } from "@tanstack/react-router";
import { Download, FileText, MessageCircle, Trash2, UserX } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { deleteAccount, exportAccountData } from "#/lib/account";
import { useT } from "#/lib/i18n";
import { toast } from "#/lib/toast";

export function DataSection({ className = "" }: { className?: string }) {
	const [exporting, setExporting] = useState(false);
	const t = useT();
	return (
		<section
			id="datos"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<FileText className="size-4 text-muted-foreground" />
				<div>
					<h2 className="font-medium">{t.settings.dataTitle}</h2>
					<p className="text-muted-foreground text-sm">{t.settings.dataHint}</p>
				</div>
			</div>
			<div className="flex flex-wrap gap-2">
				<Button variant="outline" asChild>
					<Link to="/report">
						<FileText className="size-4" /> {t.settings.reportPdf}
					</Link>
				</Button>
				<Button variant="outline" asChild>
					<Link to="/comments">
						<MessageCircle className="size-4" /> {t.nav.comments}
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
							toast.error(t.settings.exportError);
						} finally {
							setExporting(false);
						}
					}}
				>
					<Download className="size-4" />
					{exporting ? t.settings.exporting : t.settings.exportJson}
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
	const t = useT();

	return (
		<section
			id="borrar-cuenta"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:border-destructive/30 lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div className="flex items-center gap-2">
				<UserX className="size-4 text-destructive" />
				<div>
					<h2 className="font-medium">{t.settings.deleteTitle}</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.deleteHint}
					</p>
				</div>
			</div>
			{!open ? (
				<Button
					variant="outline"
					className="justify-start text-destructive hover:text-destructive"
					onClick={() => setOpen(true)}
				>
					<Trash2 className="size-4" /> {t.settings.deleteButton}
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
							setError(t.settings.deleteError);
						} finally {
							setDeleting(false);
						}
					}}
				>
					<div className="grid gap-1.5">
						<Label htmlFor="delete-password">{t.settings.yourPassword}</Label>
						<PasswordInput
							id="delete-password"
							autoComplete="current-password"
							required
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="delete-confirm">
							{t.settings.typeToConfirmBefore}
							<strong>{t.settings.deleteWord}</strong>
							{t.settings.typeToConfirmAfter}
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
							{t.common.cancel}
						</Button>
						<Button
							type="submit"
							variant="destructive"
							disabled={
								deleting ||
								confirm.trim().toUpperCase() !== t.settings.deleteWord ||
								!password
							}
						>
							{deleting ? t.settings.deleting : t.settings.deleteForever}
						</Button>
					</div>
				</form>
			)}
		</section>
	);
}
