import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import {
	DataSection,
	DeleteAccountSection,
} from "#/components/settings/account-section";
import {
	AppearanceSection,
	LanguageSection,
} from "#/components/settings/appearance-section";
import { PanelSection } from "#/components/settings/panel-section";
import { PasswordSection } from "#/components/settings/password-section";
import { PhotosSection } from "#/components/settings/photos-section";
import { RemindersSection } from "#/components/settings/reminders-section";
import { ShareSection } from "#/components/settings/share-section";
import { TemplatesSection } from "#/components/settings/templates-section";
import { WaterGoalSection } from "#/components/settings/water-goal-section";
import { Button } from "#/components/ui/button";
import { logout, useAuth } from "#/lib/auth";
import { useT } from "#/lib/i18n";

export const Route = createFileRoute("/_app/settings")({
	component: SettingsPage,
});

function SettingsPage() {
	const { user } = useAuth();
	const navigate = useNavigate();
	const t = useT();

	const handleLogout = async () => {
		await logout();
		navigate({ to: "/login" });
	};

	return (
		<div className="flex flex-col gap-6 lg:mx-auto lg:w-full lg:max-w-5xl">
			<header className="flex items-end justify-between gap-4 pt-2">
				<div>
					<h1 className="font-bold text-3xl lg:text-4xl">{t.settings.title}</h1>
					<p className="text-muted-foreground text-sm">{user?.email}</p>
				</div>
				<Button
					variant="outline"
					className="hidden text-destructive hover:text-destructive lg:inline-flex"
					onClick={handleLogout}
				>
					<LogOut className="size-4" /> {t.settings.logout}
				</Button>
			</header>

			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
				<div className="flex flex-col gap-6 lg:gap-5">
					<AppearanceSection />
					<LanguageSection />
					<PhotosSection />
					<WaterGoalSection />
					<RemindersSection />
				</div>
				<div className="flex flex-col gap-6 lg:gap-5">
					<ShareSection />
					<TemplatesSection />
					<PanelSection />
					<DataSection />
					<PasswordSection />
					<DeleteAccountSection />
				</div>

				<section id="cuenta" className="mt-4 lg:hidden">
					<Button
						variant="destructive"
						className="w-full"
						onClick={handleLogout}
					>
						<LogOut className="size-4" /> {t.settings.logout}
					</Button>
				</section>
			</div>
			<p className="text-center text-muted-foreground text-sm">
				<Link to="/privacidad" className="underline first-letter:uppercase">
					{t.auth.privacyPolicy}
				</Link>
			</p>
		</div>
	);
}
