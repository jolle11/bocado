import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { AuthLayout } from "#/components/auth-layout";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { requestPasswordReset } from "#/lib/auth";
import { useT } from "#/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
	const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(
		"idle",
	);
	const t = useT();
	const hydrated = useHydrated();

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		setState("sending");
		try {
			await requestPasswordReset(String(data.get("email")));
			setState("sent");
		} catch {
			setState("error");
		}
	}

	return (
		<AuthLayout title={t.auth.forgotTitle} tagline={t.auth.tagline}>
			{state === "sent" ? (
				<output className="block">{t.auth.forgotSent}</output>
			) : (
				<form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
					<p className="text-muted-foreground text-sm">{t.auth.forgotText}</p>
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
					{state === "error" && (
						<p role="alert" className="text-destructive text-sm">
							{t.common.actionError}
						</p>
					)}
					<Button
						type="submit"
						size="lg"
						disabled={state === "sending" || !hydrated}
					>
						{state === "sending" ? t.common.sending : t.auth.sendLink}
					</Button>
				</form>
			)}
			<p className="mt-6 text-center text-sm">
				<Link to="/login" className="text-primary underline">
					{t.auth.backToLogin}
				</Link>
			</p>
		</AuthLayout>
	);
}
