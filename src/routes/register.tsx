import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { DisplayControls } from "#/components/display-controls";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PasswordInput } from "#/components/ui/password-input";
import { register } from "#/lib/auth";
import { useT } from "#/lib/i18n";

export const Route = createFileRoute("/register")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	component: RegisterPage,
});

function RegisterPage() {
	const navigate = useNavigate();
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
			navigate({ to: "/app" });
		} catch {
			setError(t.auth.registerError);
		} finally {
			setLoading(false);
		}
	}

	return (
		<main className="flex min-h-dvh flex-col justify-center gap-8 px-6 pb-16">
			<div className="absolute top-[calc(env(safe-area-inset-top)+1rem)] right-4">
				<DisplayControls showImageToggle={false} />
			</div>
			<div className="text-center">
				<p className="font-semibold text-5xl text-primary">Bocado</p>
				<p className="mt-2 text-muted-foreground">{t.auth.createYourAccount}</p>
			</div>
			<form
				onSubmit={onSubmit}
				className="mx-auto flex w-full max-w-sm flex-col gap-4"
			>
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
				{error && <p className="text-destructive text-sm">{error}</p>}
				<Button type="submit" size="lg" disabled={loading}>
					{loading ? t.auth.creatingAccount : t.auth.createAccount}
				</Button>
				<p className="text-center text-muted-foreground text-sm">
					{t.auth.haveAccount}{" "}
					<Link to="/login" className="text-primary underline">
						{t.auth.signIn}
					</Link>
				</p>
			</form>
		</main>
	);
}
