import { useState } from "react";
import { SettingsRow } from "#/components/settings/settings-group";
import { Button } from "#/components/ui/button";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { changePassword } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { toast } from "#/lib/toast";

export function PasswordSection() {
	const [open, setOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const t = useT();

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const next = String(data.get("next"));
		if (next.length < 8) {
			setError(t.auth.passwordTooShort);
			return;
		}
		setSaving(true);
		setError(null);
		try {
			await changePassword(String(data.get("current")), next);
			toast.success(t.settings.passwordChanged);
			setOpen(false);
		} catch (changeError) {
			setError(
				(changeError as { status?: number })?.status === 400
					? t.settings.passwordError
					: t.common.actionError,
			);
		} finally {
			setSaving(false);
		}
	}

	return (
		<SettingsRow
			id="contrasena"
			title={t.settings.passwordTitle}
			hint={t.settings.passwordHint}
			action={
				!open && (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setOpen(true)}
					>
						{t.settings.changePassword}
					</Button>
				)
			}
		>
			{open && (
				<form onSubmit={onSubmit} className="grid gap-3 rounded-xl border p-3">
					<div className="grid gap-1.5">
						<Label htmlFor="current-password">
							{t.settings.currentPassword}
						</Label>
						<PasswordInput
							id="current-password"
							name="current"
							required
							autoComplete="current-password"
						/>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="next-password">{t.auth.newPassword}</Label>
						<PasswordInput
							id="next-password"
							name="next"
							required
							autoComplete="new-password"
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
								setError(null);
							}}
						>
							{t.common.cancel}
						</Button>
						<Button type="submit" disabled={saving}>
							{saving ? t.form.saving : t.common.save}
						</Button>
					</div>
				</form>
			)}
		</SettingsRow>
	);
}
