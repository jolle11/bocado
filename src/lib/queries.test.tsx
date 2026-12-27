import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { LANGUAGES, messagesFor } from "./i18n";
import { rankTags, useMealsInRange, WATER_LABELS } from "./queries";

const getFullList = vi.fn().mockResolvedValue([]);

vi.mock("./pocketbase", () => ({
	pb: {
		collection: () => ({ getFullList }),
		filter: vi.fn().mockReturnValue("day-filter"),
	},
}));

describe("useMealsInRange", () => {
	it("pide el rango en orden cronológico", async () => {
		const queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false } },
		});
		const wrapper = ({ children }: PropsWithChildren) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);

		const { result } = renderHook(
			() =>
				useMealsInRange(
					new Date("2026-07-29T12:00:00"),
					new Date("2026-07-29T12:00:00"),
				),
			{ wrapper },
		);

		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(getFullList).toHaveBeenCalledWith(
			expect.objectContaining({ sort: "eaten_at" }),
		);
	});
});

describe("etiquetas y agua", () => {
	it("ordena las etiquetas por uso", () => {
		expect(
			rankTags([
				{ tags: ["casa"] },
				{ tags: ["#Bar", "casa"] },
				{ tags: null },
			]),
		).toEqual(["casa", "bar"]);
	});

	it("reconoce el agua en todos los idiomas de la app", () => {
		for (const { code } of LANGUAGES) {
			expect(WATER_LABELS).toContain(
				messagesFor(code).entryTypes.water.toLocaleLowerCase(),
			);
		}
	});
});
