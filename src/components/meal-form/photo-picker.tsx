import { Camera, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "#/lib/i18n";
import { optimizeImage } from "#/lib/optimize-image";
import type { MealPhoto } from "#/lib/types";

export const MAX_PHOTOS = 5;

/** Estado de las fotos del formulario: las ya guardadas y las nuevas por subir. */
export function usePhotoDrafts(initialPhotos: MealPhoto[]) {
	const [existingPhotos, setExistingPhotos] = useState(initialPhotos);
	const [files, setFiles] = useState<File[]>([]);
	const [previews, setPreviews] = useState<string[]>([]);
	const [isOptimizing, setIsOptimizing] = useState(false);
	const previewsRef = useRef(previews);
	previewsRef.current = previews;

	useEffect(
		() => () => {
			for (const preview of previewsRef.current) URL.revokeObjectURL(preview);
		},
		[],
	);

	const count = existingPhotos.length + files.length;

	async function addFiles(picked: File[]) {
		const accepted = picked.slice(0, MAX_PHOTOS - count);
		if (accepted.length === 0) return;
		setIsOptimizing(true);
		try {
			const optimized = await Promise.all(accepted.map(optimizeImage));
			setFiles((current) => [...current, ...optimized]);
			setPreviews((current) => [
				...current,
				...optimized.map((file) => URL.createObjectURL(file)),
			]);
		} finally {
			setIsOptimizing(false);
		}
	}

	function removeExisting(index: number) {
		setExistingPhotos((current) => current.filter((_, i) => i !== index));
	}

	function removeNew(index: number) {
		URL.revokeObjectURL(previews[index]);
		setFiles((current) => current.filter((_, i) => i !== index));
		setPreviews((current) => current.filter((_, i) => i !== index));
	}

	return {
		existingPhotos,
		files,
		previews,
		count,
		isOptimizing,
		addFiles,
		removeExisting,
		removeNew,
	};
}

export type PhotoDrafts = ReturnType<typeof usePhotoDrafts>;

/** Tira compacta de miniaturas para el composer. */
export function PhotoStrip({
	drafts,
	disabled,
	onError,
}: {
	drafts: PhotoDrafts;
	disabled: boolean;
	onError: (message: string | null) => void;
}) {
	const fileInput = useRef<HTMLInputElement>(null);
	const t = useT();
	const { count, existingPhotos, previews, isOptimizing } = drafts;

	async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		const picked = [...(event.target.files ?? [])];
		event.target.value = "";
		onError(null);
		try {
			await drafts.addFiles(picked);
		} catch {
			onError(t.form.photosError);
		}
	}

	const thumbs = [
		...existingPhotos.map((photo, index) => ({
			key: photo.key || photo.url,
			src: photo.thumb_url || photo.url,
			remove: () => drafts.removeExisting(index),
		})),
		...previews.map((preview, index) => ({
			key: preview,
			src: preview,
			remove: () => drafts.removeNew(index),
		})),
	];

	return (
		<div
			className="-mx-1 flex gap-2 overflow-x-auto px-1 pt-1 pb-1"
			aria-busy={isOptimizing}
		>
			{thumbs.map((thumb) => (
				<div key={thumb.key} className="relative size-20 shrink-0">
					<img
						src={thumb.src}
						alt={t.form.previewAlt}
						className="size-20 rounded-2xl object-cover"
						width={160}
						height={160}
						decoding="async"
					/>
					<button
						type="button"
						className="absolute -top-1 -right-1 rounded-full bg-black/70 p-1 text-white"
						onClick={thumb.remove}
						aria-label={t.form.removePhoto}
					>
						<X className="size-3.5" />
					</button>
				</div>
			))}
			{count < MAX_PHOTOS && (
				<button
					type="button"
					disabled={disabled}
					onClick={() => fileInput.current?.click()}
					className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-border border-dashed text-muted-foreground hover:bg-accent/50 disabled:opacity-50 in-aria-busy:animate-pulse"
					aria-label={count === 0 ? t.form.takePhotos : t.form.addMorePhotos}
				>
					{count === 0 ? (
						<Camera className="size-6" />
					) : (
						<ImagePlus className="size-6" />
					)}
					<span className="text-xs">{`${count}/${MAX_PHOTOS}`}</span>
				</button>
			)}
			<input
				ref={fileInput}
				type="file"
				accept="image/*"
				multiple
				className="hidden"
				onChange={handleChange}
			/>
		</div>
	);
}
