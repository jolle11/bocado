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
import { register } from "#/lib/auth";
import { useT } from "#/lib/i18n";
import { validateRedirect } from "#/lib/redirect";

export const Route = createFileRoute("/register")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	validateSearch: validateRedirect,
	component: RegisterPage,
});

function RegisterPage() {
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
		const password = String(data.get("password"));
		if (password.length < 8) {
			setError(t.auth.passwordTooShort);
			return;
		}
		setLoading(true);
		setError(null);
		try {
			await register(
				String(data.get("email")),
				password,
				String(data.get("name")),
			);
			navigate({ to: redirect ?? "/app" });
		} catch (registerError) {
			const fields = (registerError as { data?: { data?: object } })?.data
				?.data;
			setError(
				fields && "email" in fields ? t.auth.emailTaken : t.auth.registerError,
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<AuthLayout title={t.auth.createYourAccount} tagline={t.auth.tagline}>
			<form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
				<div className="grid gap-2">
					<Label htmlFor="name">{t.auth.name}</Label>
					<Input id="name" name="name" required autoComplete="name" />
				</div>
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
						autoComplete="new-password"
					/>
				</div>
				<p className="text-muted-foreground text-xs">
					{t.auth.privacyBefore}
					<Link to="/privacidad" className="underline">
						{t.auth.privacyPolicy}
					</Link>
					.
				</p>
				{error && (
					<p role="alert" className="text-destructive text-sm">
						{error}
					</p>
				)}
				<Button type="submit" size="lg" disabled={loading || !hydrated}>
					{loading ? t.auth.creatingAccount : t.auth.createAccount}
				</Button>
				<p className="text-center text-muted-foreground text-sm">
					{t.auth.haveAccount}{" "}
					<Link
						to="/login"
						search={{ redirect }}
						className="text-primary underline"
					>
						{t.auth.signIn}
					</Link>
				</p>
			</form>
		</AuthLayout>
	);
}
