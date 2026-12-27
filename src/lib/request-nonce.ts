import {
	createIsomorphicFn,
	getGlobalStartContext,
} from "@tanstack/react-start";

/** Nonce de la CSP de esta petición; el router lo pone en sus scripts. */
export const getRequestNonce = createIsomorphicFn()
	.server(
		() => (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce,
	)
	.client((): string | undefined => undefined);
