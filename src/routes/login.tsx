import {
	createFileRoute,
	Link,
	useHydrated,
	useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import { AuthLayout } from "#/components/auth-layout";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { login } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { validateRedirect } from "#/lib/redirect";

export const Route = createFileRoute("/login")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	validateSearch: validateRedirect,
	component: LoginPage,
});

function LoginPage() {
	const navigate = useNavigate();
	const { redirect } = Route.useSearch();
	// Sin hidratar, el navegador enviaría la contraseña en la URL.
	const hydrated = useHydrated();
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const t = useT();

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const data = new FormData(e.currentTarget);
		setLoading(true);
		setError(null);
		try {
			await login(String(data.get("email")), String(data.get("password")));
			navigate({ to: redirect ?? "/app" });
		} catch (loginError) {
			setError(
				(loginError as { status?: number })?.status === 400
					? t.auth.loginError
					: t.common.actionError,
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<AuthLayout title={t.auth.login} tagline={t.auth.tagline}>
			<form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
				<div className="grid gap-2">
					<Label htmlFor="email">{t.common.email}</Label>
					<Input
						id="email"
						name="email"
						type="email"
						required
						autoComplete="email"
					/>
				</div>
				<div className="grid gap-2">
					<Label htmlFor="password">{t.common.password}</Label>
					<PasswordInput
						id="password"
						name="password"
						required
						autoComplete="current-password"
					/>
				</div>
				{error && (
					<p role="alert" className="text-destructive text-sm">
						{error}
					</p>
				)}
				<Button type="submit" size="lg" disabled={loading || !hydrated}>
					{loading ? t.auth.loggingIn : t.auth.login}
				</Button>
				<p className="text-center text-sm">
					<Link to="/forgot-password" className="text-primary underline">
						{t.auth.forgotLink}
					</Link>
				</p>
				<p className="text-center text-muted-foreground text-sm">
					{t.auth.noAccount}{" "}
					<Link
						to="/register"
						search={{ redirect }}
						className="text-primary underline"
					>
						{t.auth.signUp}
					</Link>
				</p>
			</form>
		</AuthLayout>
	);
}
