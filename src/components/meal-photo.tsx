import { useState } from "react";
import type { MealPhoto } from "#/lib/types";

/** Miniatura de una foto; si no existe o no carga, la foto completa. */
export function MealPhotoThumb({
	photo,
	alt,
	className,
	width,
	height,
}: {
	photo: MealPhoto;
	alt: string;
	className?: string;
	width: number;
	height: number;
}) {
	const [thumbFailed, setThumbFailed] = useState(false);
	const useThumb = Boolean(photo.thumb_url) && !thumbFailed;
	return (
		<img
			src={useThumb ? photo.thumb_url : photo.url}
			alt={alt}
			className={className}
			width={width}
			height={height}
			loading="lazy"
			decoding="async"
			onError={() => useThumb && setThumbFailed(true)}
		/>
	);
}
