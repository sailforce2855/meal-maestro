import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StepsInput } from "../steps-input";

const onChange = vi.fn();

function Form({ value }: { value: string }) {
  const [text, setText] = useState(value);
  return (
    <>
      <StepsInput
        value={text}
        onChange={(next) => {
          onChange(next);
          setText(next);
        }}
      />
      <button onClick={() => setText("1. Nieuw")}>replace</button>
    </>
  );
}

const fields = () => screen.getAllByRole<HTMLTextAreaElement>("textbox");
const texts = () => fields().map((field) => field.value);
const type = (index: number, value: string, caret = value.length) =>
  fireEvent.change(fields()[index], {
    target: { value, selectionStart: caret, selectionEnd: caret },
  });

describe("StepsInput", () => {
  it("adds a step with Enter and numbers the steps again", () => {
    render(<Form value={"1. Kook\n2. Bak"} />);
    type(0, "Kook\n");
    expect(texts()).toEqual(["Kook", "", "Bak"]);
    expect(fields()[1]).toHaveFocus();
    type(1, "Pluk");
    expect(onChange).toHaveBeenLastCalledWith("1. Kook\n2. Pluk\n3. Bak");
  });

  it("splits a step at the caret and joins it again with Backspace", () => {
    render(<Form value="1. Kook de rijst" />);
    type(0, "Kook\n de rijst", 5);
    expect(texts()).toEqual(["Kook", "de rijst"]);
    expect(fields()[1].selectionStart).toBe(0);
    fireEvent.keyDown(fields()[1], { key: "Backspace" });
    expect(texts()).toEqual(["Kook de rijst"]);
    expect(fields()[0].selectionStart).toBe(4);
  });

  it("divides a pasted list over the fields", () => {
    render(<Form value="" />);
    type(0, "1. Kook\n\n2. Bak\n- Eet\n");
    expect(texts()).toEqual(["Kook", "Bak", "Eet"]);
  });

  it("removes a step but keeps one field", () => {
    render(<Form value={"1. Kook\n2. Bak"} />);
    fireEvent.click(screen.getAllByRole("button", { name: /removeStep/ })[0]);
    expect(onChange).toHaveBeenLastCalledWith("1. Bak");
    fireEvent.click(screen.getByRole("button", { name: /removeStep/ }));
    expect(texts()).toEqual([""]);
  });

  it("keeps text without a number and follows changes from outside", () => {
    render(<Form value={"1. Kook\nTip: met zout"} />);
    expect(texts()).toEqual(["Kook", "Tip: met zout"]);
    type(0, "Bak op 200 0C.");
    expect(texts()[0]).toBe("Bak op 200 °C.");
    expect(onChange).toHaveBeenLastCalledWith("1. Bak op 200 °C.\nTip: met zout");
    fireEvent.click(screen.getByText("replace"));
    expect(texts()).toEqual(["Nieuw"]);
  });
});
