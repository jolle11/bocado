import { Eye, EyeOff } from "lucide-react";
import type * as React from "react";
import { useState } from "react";

import { Input } from "#/components/ui/input.tsx";
import { useT } from "#/lib/i18n";
import { cn } from "#/lib/utils.ts";

function PasswordInput({
	className,
	...props
}: Omit<React.ComponentProps<"input">, "type">) {
	const t = useT();
	const [visible, setVisible] = useState(false);
	const label = visible ? t.common.hidePassword : t.common.showPassword;
	return (
		<div className="relative">
			<Input
				type={visible ? "text" : "password"}
				className={cn("pr-10", className)}
				{...props}
			/>
			<button
				type="button"
				onClick={() => setVisible((v) => !v)}
				aria-label={label}
				aria-pressed={visible}
				title={label}
				className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
			>
				{visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
			</button>
		</div>
	);
}

export { PasswordInput };
