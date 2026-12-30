import { useNavigate } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState } from "react";
import { SettingsRow } from "#/components/settings/settings-group";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { deleteAccount, exportAccountData } from "#/lib/account";
import { useT } from "#/lib/i18n";
import { toast } from "#/lib/toast";

export function ExportSection() {
	const [exporting, setExporting] = useState(false);
	const t = useT();
	return (
		<SettingsRow
			id="datos"
			title={t.settings.exportJson}
			action={
				<Button
					variant="outline"
					size="sm"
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
					{exporting ? t.settings.exporting : t.settings.download}
				</Button>
			}
		/>
	);
}

export function DeleteAccountSection() {
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [deleting, setDeleting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const t = useT();

	return (
		<SettingsRow
			id="borrar-cuenta"
			title={t.settings.deleteTitle}
			hint={t.settings.deleteHint}
			action={
				!open && (
					<Button
						variant="outline"
						size="sm"
						className="text-destructive hover:text-destructive"
						onClick={() => setOpen(true)}
					>
						{t.settings.deleteTitle}
					</Button>
				)
			}
		>
			{open && (
				<form
					className="grid gap-3"
					onSubmit={async (event) => {
						event.preventDefault();
						setDeleting(true);
						setError(null);
						try {
							await deleteAccount(password);
							navigate({ to: "/" });
						} catch (deleteError) {
							setError(
								(deleteError as { status?: number })?.status === 400
									? t.settings.deleteWrongPassword
									: t.settings.deleteError,
							);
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
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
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
		</SettingsRow>
	);
}
