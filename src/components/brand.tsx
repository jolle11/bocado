import { useId } from "react";

/** The bitten "b". Same drawing as scripts/generate-brand-assets.mjs. */
export function BrandMark({ className = "" }: { className?: string }) {
	const id = useId();
	return (
		<svg viewBox="22 11 60 79" className={className} aria-hidden="true">
			<mask id={id}>
				<rect width="100" height="100" fill="#fff" />
				<circle cx="53" cy="60" r="10.5" />
				<circle cx="63.5" cy="32" r="7" />
				<circle cx="74.5" cy="38.5" r="8.5" />
				<circle cx="81.5" cy="50" r="7" />
			</mask>
			<g fill="currentColor" mask={`url(#${id})`}>
				<path d="M24 21.5a8.5 8.5 0 0 1 17 0V60H24z" />
				<circle cx="52" cy="60" r="28" />
			</g>
		</svg>
	);
}

export function Wordmark({ className = "" }: { className?: string }) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 font-bold font-display text-2xl leading-none tracking-[-0.05em] ${className}`}
		>
			<BrandMark className="h-[1.25em] w-auto" />
			bocado
		</span>
	);
}

/** A plate; it gets a bite once there is something logged on it. */
export function Plate({
	bitten = false,
	className = "",
}: {
	bitten?: boolean;
	className?: string;
}) {
	const id = useId();
	return (
		<svg viewBox="0 0 100 100" className={className} aria-hidden="true">
			<mask id={id}>
				<rect width="100" height="100" fill="#fff" />
				{bitten && (
					<>
						<circle cx="66" cy="4" r="10" />
						<circle cx="82" cy="14" r="12" />
						<circle cx="95" cy="31" r="10" />
					</>
				)}
			</mask>
			<g mask={`url(#${id})`}>
				<circle cx="50" cy="50" r="48" fill="currentColor" />
				<circle
					cx="50"
					cy="50"
					r="35"
					fill="none"
					stroke="#000"
					strokeOpacity="0.12"
					strokeWidth="2.5"
				/>
			</g>
		</svg>
	);
}
