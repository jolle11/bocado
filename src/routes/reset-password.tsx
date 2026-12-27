import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthLayout } from "#/components/auth-layout";
import { Button } from "#/components/ui/button";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { confirmPasswordReset } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { toast } from "#/lib/toast";

export const Route = createFileRoute("/reset-password")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	component: ResetPasswordPage,
});

function ResetPasswordPage() {
	const navigate = useNavigate();
	// El token llega tras "#": así no viaja al servidor ni queda en sus registros.
	const [token, setToken] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [invalid, setInvalid] = useState(false);
	const [saving, setSaving] = useState(false);
	const t = useT();

	useEffect(() => {
		setToken(window.location.hash.slice(1));
	}, []);

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!token) return;
		const password = String(
			new FormData(event.currentTarget).get("password") ?? "",
		);
		if (password.length < 8) {
			setError(t.auth.passwordTooShort);
			return;
		}
		setSaving(true);
		setError(null);
		try {
			await confirmPasswordReset(token, password);
			toast.success(t.settings.passwordChanged);
			navigate({ to: "/login", replace: true });
		} catch (resetError) {
			if ((resetError as { status?: number })?.status === 400) setInvalid(true);
			else setError(t.common.actionError);
		} finally {
			setSaving(false);
		}
	}

	return (
		<AuthLayout title={t.auth.resetTitle} tagline={t.auth.tagline}>
			{token === "" || invalid ? (
				<div className="flex flex-col items-start gap-4">
					<p role="alert">{t.auth.resetInvalid}</p>
					<Button asChild>
						<Link to="/forgot-password">{t.auth.forgotTitle}</Link>
					</Button>
				</div>
			) : (
				<form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
					<div className="grid gap-2">
						<Label htmlFor="password">{t.auth.newPassword}</Label>
						<PasswordInput
							id="password"
							name="password"
							required
							autoComplete="new-password"
						/>
					</div>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<Button type="submit" size="lg" disabled={saving || !token}>
						{saving ? t.form.saving : t.settings.changePassword}
					</Button>
				</form>
			)}
		</AuthLayout>
	);
}
