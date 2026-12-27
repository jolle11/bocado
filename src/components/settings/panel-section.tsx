import { Link } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { Button } from "#/components/ui/button";
import { useT } from "#/lib/i18n";

export function PanelSection() {
	const t = useT();
	return (
		<section
			id="panel"
			className="flex flex-col gap-3 rounded-3xl border bg-card p-5"
		>
			<div className="flex items-center gap-2">
				<Users className="size-4 shrink-0 text-muted-foreground" />
				<div>
					<h2 className="font-medium">{t.settings.panelTitle}</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.panelHint}
					</p>
				</div>
			</div>
			<Button variant="outline" className="self-start" asChild>
				<Link to="/patients">{t.settings.panelOpen}</Link>
			</Button>
		</section>
	);
}
