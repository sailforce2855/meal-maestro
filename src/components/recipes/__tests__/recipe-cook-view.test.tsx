import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeCookView } from "@/components/recipes/recipe-cook-view";
import type { Recipe } from "@/types/recipe";

const recipe = {
  id: "r1",
  title: "Tortelli",
  servings: 4,
  ingredients: [],
  description: "",
  sections: ["Deeg", "Vulling", "Saus"].map((title) => ({
    id: title,
    title,
    ingredients: [{ id: title, name: `bloem ${title}`, amount: 1, unit: null }],
    instructions: `1. Meng ${title}\n2. Bak ${title}`,
  })),
} as unknown as Recipe;

const t = (key: string, values?: Record<string, string | number>) =>
  values ? `${key} ${Object.values(values).join()}` : key;

const view = (value = recipe) =>
  render(
    <RecipeCookView
      recipe={value}
      formatIngredient={({ name }) => ({ amount: "1", name, notes: "" })}
      t={t}
      onStop={vi.fn()}
    />
  );

describe("RecipeCookView", () => {
  const scrolledTo: (string | null)[] = [];

  beforeEach(() => {
    localStorage.clear();
    scrolledTo.length = 0;
    Element.prototype.scrollIntoView = function () {
      scrolledTo.push(this.querySelector("h2")?.textContent ?? null);
    };
  });

  it("moves between sections with the arrows", () => {
    view();
    fireEvent.click(screen.getByLabelText("cookView.next Vulling"));
    fireEvent.click(screen.getByLabelText("cookView.next Saus"));
    fireEvent.click(screen.getByLabelText("cookView.previous Vulling"));
    expect(scrolledTo).toEqual(["Vulling", "Saus", "Vulling"]);
    expect(screen.getAllByLabelText(/cookView.previous/)).toHaveLength(2);
    expect(screen.getAllByLabelText(/cookView.next/)).toHaveLength(2);
  });

  it("has no arrows when there is a single section", () => {
    view({ ...recipe, sections: recipe.sections!.slice(0, 1) });
    expect(screen.queryByLabelText(/cookView.(next|previous)/)).toBeNull();
  });

  it("also numbers the only step of a section", () => {
    view({ ...recipe, sections: [{ ...recipe.sections![0], instructions: "1. Meng" }] });
    expect(screen.getByRole("button", { name: /Meng/ })).toHaveTextContent("1Meng");
  });

  it("keeps ticks when the page is opened again, until they are cleared", () => {
    const first = view();
    const step = () => screen.getByRole("button", { name: /Meng Deeg/ });
    fireEvent.click(step());
    expect(step()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Bak Deeg/ })).toHaveAttribute(
      "aria-current",
      "step"
    );
    first.unmount();

    view();
    expect(step()).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByText("cookView.clear"));
    expect(step()).toHaveAttribute("aria-pressed", "false");
  });
});
