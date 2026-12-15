import { Eye, EyeOff } from "lucide-react";
import { Button } from "#/components/ui/button";
import { useT } from "#/lib/i18n";
import { useImagePreference } from "#/lib/preferences";

export function PhotosSection({ className = "" }: { className?: string }) {
	const { showImages, setShowImages } = useImagePreference();
	const t = useT();

	return (
		<section
			id="fotos"
			className={`flex flex-col gap-3 lg:rounded-2xl lg:border lg:bg-card lg:p-5 lg:shadow-sm ${className}`}
		>
			<div>
				<h2 className="font-medium">{t.settings.photosTitle}</h2>
				<p className="text-muted-foreground text-sm">{t.settings.photosHint}</p>
			</div>
			<Button
				variant="outline"
				onClick={() => setShowImages(!showImages)}
				className="justify-start"
			>
				{showImages ? (
					<Eye className="size-4" />
				) : (
					<EyeOff className="size-4" />
				)}
				{showImages ? t.settings.photosVisible : t.settings.photosHidden}
			</Button>
		</section>
	);
}
