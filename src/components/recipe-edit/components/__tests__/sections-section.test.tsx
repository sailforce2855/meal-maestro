import { render, screen, fireEvent } from "@testing-library/react";
import { SectionsSection } from "../sections-section";

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: null, profile: null }),
}));
vi.mock("@/contexts/custom-units-context", () => ({
  useCustomUnits: () => ({ customUnits: [], createCustomUnit: vi.fn() }),
}));

const baseSection = {
  id: "section-1",
  title: "Prep",
  ingredients: [],
  instructions: "Mix well",
};

describe("SectionsSection", () => {
  it("updates section title and hides remove when only one section", () => {
    const handleChange = vi.fn();

    render(
      <SectionsSection
        sections={[baseSection]}
        onChange={handleChange}
        onAddSection={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: /removeSection/i })).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("sectionTitle"), {
      target: { value: "New title" },
    });

    expect(handleChange).toHaveBeenCalledWith([
      expect.objectContaining({ title: "New title" }),
    ]);
  });

  it("allows removing additional sections", () => {
    const handleChange = vi.fn();

    render(
      <SectionsSection
        sections={[baseSection, { ...baseSection, id: "section-2" }]}
        onChange={handleChange}
        onAddSection={vi.fn()}
      />
    );

    const removeButtons = screen.getAllByRole("button", { name: /removeSection/i });
    fireEvent.click(removeButtons[1]);

    expect(handleChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "section-1" }),
    ]);
  });

  it("invokes add section callback", () => {
    const handleAdd = vi.fn();

    render(
      <SectionsSection
        sections={[baseSection]}
        onChange={vi.fn()}
        onAddSection={handleAdd}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "addSection" }));

    expect(handleAdd).toHaveBeenCalledTimes(1);
  });

  it("can remove the last ingredient of a section", () => {
    const handleChange = vi.fn();
    const ingredients = [{ id: "ing-1", name: "Salt", amount: null, unit: null }];

    const { container } = render(
      <SectionsSection
        sections={[{ ...baseSection, ingredients }]}
        onChange={handleChange}
        onAddSection={vi.fn()}
      />
    );

    const remove = container.querySelector("button:has(svg.lucide-x)");
    fireEvent.click(remove!);

    expect(handleChange).toHaveBeenCalledWith([
      expect.objectContaining({ ingredients: [] }),
    ]);
  });
});
