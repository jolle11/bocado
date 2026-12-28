import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import {
	DeleteAccountSection,
	ExportSection,
} from "#/components/settings/account-section";
import {
	AppearanceSection,
	LanguageSection,
} from "#/components/settings/appearance-section";
import { PasswordSection } from "#/components/settings/password-section";
import { PhotosSection } from "#/components/settings/photos-section";
import { RemindersSection } from "#/components/settings/reminders-section";
import {
	SettingsGroup,
	SettingsLink,
} from "#/components/settings/settings-group";
import { ShareSection } from "#/components/settings/share-section";
import { TemplatesSection } from "#/components/settings/templates-section";
import { WaterGoalSection } from "#/components/settings/water-goal-section";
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
			<header className="pt-2">
				<h1 className="font-bold text-3xl lg:text-4xl">{t.settings.title}</h1>
				<p className="text-muted-foreground text-sm">{user?.email}</p>
			</header>

			<div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
				<div className="flex min-w-0 flex-col gap-8">
					<SettingsGroup title={t.settings.groupShare}>
						<ShareSection />
						<SettingsLink to="/report" title={t.settings.reportPdf} />
						<SettingsLink to="/comments" title={t.nav.comments} />
						<SettingsLink
							to="/patients"
							title={t.settings.panelTitle}
							hint={t.settings.panelHint}
						/>
					</SettingsGroup>
					<SettingsGroup title={t.nav.diary}>
						<WaterGoalSection />
						<PhotosSection />
						<TemplatesSection />
					</SettingsGroup>
				</div>
				<div className="flex min-w-0 flex-col gap-8">
					<SettingsGroup title={t.settings.groupAlerts}>
						<RemindersSection />
					</SettingsGroup>
					<SettingsGroup title={t.settings.appearance}>
						<AppearanceSection />
						<LanguageSection />
					</SettingsGroup>
					<SettingsGroup title={t.settings.groupAccount}>
						<ExportSection />
						<PasswordSection />
						<DeleteAccountSection />
						<button
							type="button"
							id="cuenta"
							onClick={handleLogout}
							className="flex w-full items-center gap-2 p-5 text-left font-medium transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
						>
							<LogOut className="size-4" /> {t.settings.logout}
						</button>
					</SettingsGroup>
				</div>
			</div>
			<p className="text-center text-muted-foreground text-sm">
				<Link to="/privacidad" className="underline first-letter:uppercase">
					{t.auth.privacyPolicy}
				</Link>
			</p>
		</div>
	);
}
