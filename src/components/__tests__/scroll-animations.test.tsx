import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollAnimation } from "@/components/ui/scroll-animations";

let observed: Element[] = [];
let notify: (isIntersecting: boolean) => void = () => {};

class MockIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    notify = (isIntersecting) =>
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver
      );
  }
  observe(element: Element) {
    observed.push(element);
  }
  unobserve() {}
  disconnect() {}
}

describe("ScrollAnimation textReveal", () => {
  beforeEach(() => {
    observed = [];
    vi.useFakeTimers();
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("observes an element that is not clipped itself", () => {
    render(
      <ScrollAnimation animation="textReveal">
        <h1>Title</h1>
      </ScrollAnimation>
    );

    expect(observed).toHaveLength(1);
    expect(observed[0].className).not.toContain("clip-path");
    expect(observed[0]).toContainElement(screen.getByText("Title"));
  });

  it("reveals the content once it is in view", () => {
    render(
      <ScrollAnimation animation="textReveal" delay={0.2}>
        <h1>Title</h1>
      </ScrollAnimation>
    );
    const animated = screen.getByText("Title").parentElement;
    expect(animated).toHaveClass("opacity-0");

    act(() => {
      notify(true);
      vi.advanceTimersByTime(200);
    });

    expect(animated).toHaveClass("opacity-100");
  });
});
