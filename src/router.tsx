import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { getMessages } from "./lib/i18n";
import {
	QUERY_CACHE_MAX_AGE,
	QueryPersistenceProvider,
} from "./lib/query-persistence";
import { getRequestNonce } from "./lib/request-nonce";
import { toast } from "./lib/toast";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const queryClient = new QueryClient({
		// Ninguna acción falla en silencio, salvo que la pantalla ya lo muestre.
		mutationCache: new MutationCache({
			onError: (error, _variables, _context, mutation) => {
				console.error("Mutation failed", error);
				if (!mutation.meta?.handlesError) {
					toast.error(getMessages().common.actionError);
				}
			},
		}),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				gcTime: QUERY_CACHE_MAX_AGE,
				retry: 1,
			},
			mutations: {
				// Sin conexión fallan al momento en vez de quedarse esperando.
				networkMode: "always",
			},
		},
	});

	const router = createTanStackRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		ssr: { nonce: getRequestNonce() },
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		Wrap: ({ children }) => (
			<QueryPersistenceProvider client={queryClient}>
				{children}
			</QueryPersistenceProvider>
		),
	});

	setupRouterSsrQueryIntegration({
		router,
		queryClient,
		wrapQueryClient: false,
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}

declare module "@tanstack/react-query" {
	interface Register {
		mutationMeta: { handlesError?: boolean };
	}
}
