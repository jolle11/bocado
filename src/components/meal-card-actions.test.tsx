import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { Meal } from "#/lib/types";
import { MealCard } from "./meal-card";

const openNew = vi.fn();
vi.mock("#/lib/composer", () => ({
	useComposer: () => ({ openNew, openEdit: vi.fn() }),
}));
vi.mock("@tanstack/react-router", () => ({
	Link: (props: { children: React.ReactNode }) => (
		<a href="/">{props.children}</a>
	),
}));

const meal: Meal = {
	id: "m1",
	user: "u",
	description: "Lentejas",
	photo_url: "",
	photo_key: "",
	photos: [
		{
			url: "https://a.ufs.sh/f/full",
			key: "full",
			thumb_url: "https://a.ufs.sh/f/thumb",
			thumb_key: "thumb",
		},
	],
	entry_type: "meal",
	meal_type: "comida",
	eaten_at: "2026-12-14T14:00:00.000Z",
	created: "",
	updated: "",
};

it("los botones de la tarjeta funcionan y la miniatura tiene respaldo", () => {
	const onDelete = vi.fn();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MealCard meal={meal} comments={[]} onDelete={onDelete} />
		</QueryClientProvider>,
	);
	fireEvent.click(screen.getByRole("button", { name: "Borrar entrada" }));
	expect(onDelete).toHaveBeenCalledWith("m1");
	fireEvent.click(screen.getByRole("button", { name: "Repetir entrada" }));
	expect(openNew).toHaveBeenCalledWith({ repeat: "m1" });

	const image = screen.getByRole("img") as HTMLImageElement;
	expect(image.src).toBe("https://a.ufs.sh/f/thumb");
	fireEvent.error(image);
	expect(image.src).toBe("https://a.ufs.sh/f/full");
});
