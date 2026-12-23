import { Switch } from "#/components/ui/switch";
import { useT } from "#/lib/i18n";
import { useImagePreference } from "#/lib/preferences";

export function PhotosSection({ className = "" }: { className?: string }) {
	const { showImages, setShowImages } = useImagePreference();
	const t = useT();

	return (
		<section
			id="fotos"
			className={`flex flex-col gap-3 rounded-3xl border bg-card p-5 ${className}`}
		>
			<div className="flex items-center gap-3">
				<div className="min-w-0 flex-1">
					<h2 id="photos-title" className="font-medium">
						{t.settings.photosTitle}
					</h2>
					<p className="text-muted-foreground text-sm">
						{t.settings.photosHint}
					</p>
				</div>
				<Switch
					aria-labelledby="photos-title"
					checked={showImages}
					onCheckedChange={setShowImages}
				/>
			</div>
		</section>
	);
}
