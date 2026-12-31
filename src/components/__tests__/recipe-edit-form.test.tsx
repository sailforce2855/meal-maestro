import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { RecipeEditForm } from "@/components/recipe-edit-form";
import {
  RecipeCategory,
  RecipeSeason,
  type Recipe,
  type RecipeInput,
} from "@/types/recipe";

vi.mock("@/components/recipe-edit/hooks/use-auto-save", () => ({
  useAutoSave: vi.fn(),
}));

vi.mock("@/components/recipe-edit/components/basic-information-section", () => ({
  BasicInformationSection: ({
    formData,
    onFormDataChange,
  }: {
    formData: RecipeInput;
    onFormDataChange: (updates: Partial<RecipeInput>) => void;
  }) => (
    <input
      data-testid="title-input"
      value={formData.title}
      onChange={(e) => onFormDataChange({ title: (e.target as HTMLInputElement).value })}
    />
  ),
}));

vi.mock("@/components/recipe-edit/components/ingredients-section", () => ({
  IngredientsSection: ({ loading }: { loading?: boolean }) => (
    <div>{loading ? "ingredients-loading" : "IngredientsSection"}</div>
  ),
}));

vi.mock("@/components/recipe-edit/components/instructions-section", () => ({
  InstructionsSection: ({
    onDescriptionChange,
  }: {
    onDescriptionChange: (description: string) => void;
  }) => (
    <button onClick={() => onDescriptionChange("new instructions")}>
      InstructionsSection
    </button>
  ),
}));

vi.mock("@/components/recipe-edit/components/sections-section", () => ({
  SectionsSection: ({ onAddSection }: { onAddSection: () => void }) => (
    <div>
      SectionsSection
      <button onClick={onAddSection}>add-section</button>
    </div>
  ),
}));

vi.mock("@/components/recipe-edit/components/categorized-tag-selector", () => ({
  CategorizedTagSelector: () => <div>Tags</div>,
}));

vi.mock("@/components/recipe-edit/components/form-layout-renderer", () => ({
  FormLayoutRenderer: ({
    children,
  }: {
    children: ReactNode;
  }) => <div>{children}</div>,
}));

const baseRecipe: Recipe = {
  id: "recipe-1",
  user_id: "user-1",
  title: "Test Recipe",
  ingredients: [{ id: "ing-1", name: "Salt", amount: 1, unit: "tsp" }],
  sections: [],
  servings: 2,
  description: "A test recipe",
  category: RecipeCategory.MAIN_COURSE,
  season: RecipeSeason.YEAR_ROUND,
  cuisine: undefined,
  diet_types: [],
  cooking_methods: [],
  dish_types: [],
  proteins: [],
  occasions: [],
  characteristics: [],
  image_url: null,
  image_metadata: null,
  last_eaten: undefined,
  nutrition: null,
};

describe("RecipeEditForm", () => {
  it("shows validation errors when required fields are empty", async () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    render(
      <RecipeEditForm
        recipe={{ ...baseRecipe, title: "" }}
        onSave={handleSave}
        standalone
      />
    );

    fireEvent.change(screen.getByTestId("title-input"), {
      target: { value: "" },
    });

    fireEvent.click(screen.getByText("saveChanges"));

    expect(handleSave).not.toHaveBeenCalled();
    expect(await screen.findByText(/titleMissing/)).toBeInTheDocument();
  });

  it("toggles between ingredients and sections modes", () => {
    render(
      <RecipeEditForm recipe={baseRecipe} onSave={vi.fn()} standalone />
    );

    expect(screen.getByText("SectionsSection")).toBeInTheDocument();
    const toggle = screen.getByRole("checkbox");
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(screen.queryByText("SectionsSection")).not.toBeInTheDocument();
    expect(screen.getByText("IngredientsSection")).toBeInTheDocument();
  });

  it("saves a simple recipe without sections, also when nothing was changed", async () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    render(
      <RecipeEditForm recipe={baseRecipe} onSave={handleSave} standalone />
    );
    fireEvent.click(screen.getByText("saveChanges"));

    await waitFor(() => expect(handleSave).toHaveBeenCalledOnce());
    expect(handleSave.mock.calls[0][0]).toMatchObject({
      sections: [],
      ingredients: baseRecipe.ingredients,
      description: "1. A test recipe",
    });
  });

  it("saves headings in the instructions as sections", async () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    const description = "**Rijst**\nKook met salt.\n**Saus**\nMeng pepper.";
    const ingredients = [
      ...baseRecipe.ingredients,
      { id: "ing-2", name: "Pepper", amount: 1, unit: "g" },
    ];
    render(
      <RecipeEditForm
        recipe={{ ...baseRecipe, description, ingredients }}
        onSave={handleSave}
        standalone
      />
    );
    fireEvent.click(screen.getByText("saveChanges"));

    await waitFor(() => expect(handleSave).toHaveBeenCalledOnce());
    const saved = handleSave.mock.calls[0][0];
    expect(saved.description).toBe("");
    expect(saved.sections).toMatchObject([
      { title: "Rijst", instructions: "1. Kook met salt.", ingredients: [{ name: "Salt" }] },
      { title: "Saus", instructions: "1. Meng pepper.", ingredients: [{ name: "Pepper" }] },
    ]);
  });

  it("saves a section with only steps and leaves out blank ingredient rows", async () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    const blank = { id: "ing-2", name: "", amount: null, unit: null };
    const sections = [
      { id: "s1", title: "Soep", instructions: "1. Kook.", ingredients: baseRecipe.ingredients },
      { id: "s2", title: "Afwerking", instructions: "1. Serveer.", ingredients: [blank] },
    ];
    render(
      <RecipeEditForm
        recipe={{ ...baseRecipe, sections, ingredients: [...baseRecipe.ingredients, blank] }}
        onSave={handleSave}
        standalone
      />
    );
    fireEvent.click(screen.getByText("saveChanges"));

    await waitFor(() => expect(handleSave).toHaveBeenCalledOnce());
    const saved = handleSave.mock.calls[0][0];
    expect(saved.ingredients).toEqual(baseRecipe.ingredients);
    expect(saved.sections[1]).toMatchObject({ title: "Afwerking", ingredients: [] });
  });
});
