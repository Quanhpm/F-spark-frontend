import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { VerticalCarousel } from "./vertical-carousel";

const items = [{ id: "first" }, { id: "second" }, { id: "third" }];

function renderCarousel(props: { hasMoreItems?: boolean; paused?: boolean } = {}) {
  return render(
    <VerticalCarousel
      autoScrollMsPerCard={10_000}
      emptyState={<p>Empty</p>}
      items={items}
      label="Showcase"
      onSelect={vi.fn()}
      renderItem={(item) => <p>{item.id}</p>}
      {...props}
    />,
  );
}

function activeCard(container: HTMLElement) {
  return container.querySelector('[aria-hidden="false"]')?.textContent;
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("VerticalCarousel", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "performance",
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("glides one card forward roughly every ten seconds", () => {
    const { container } = renderCarousel();
    expect(activeCard(container)).toBe("first");

    wait(4_000);
    expect(activeCard(container)).toBe("first");

    wait(7_000);
    expect(activeCard(container)).toBe("second");

    wait(10_000);
    expect(activeCard(container)).toBe("third");

    // It keeps going round instead of stopping at the end.
    wait(10_000);
    expect(activeCard(container)).toBe("first");
  });

  it("stays still while paused", () => {
    const { container } = renderCarousel({ paused: true });
    wait(30_000);
    expect(activeCard(container)).toBe("first");
  });

  it("waits on the last loaded card while more cards are loading", () => {
    const { container } = renderCarousel({ hasMoreItems: true });
    wait(60_000);
    expect(activeCard(container)).toBe("third");
  });

  it("holds still for a moment after the viewer scrolls by hand", () => {
    const { container } = renderCarousel();
    wait(4_000);
    fireEvent.wheel(screen.getByRole("region", { name: "Showcase" }), { deltaY: 1 });
    // Without the hold it would have glided past the halfway point by now.
    wait(2_500);
    expect(activeCard(container)).toBe("first");

    wait(10_000);
    expect(activeCard(container)).toBe("second");
  });
});
