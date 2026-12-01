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

function activeSlot(container: HTMLElement) {
  return container.querySelector<HTMLElement>('[aria-hidden="false"]');
}

function activeCard(container: HTMLElement) {
  return activeSlot(container)?.textContent;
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
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("rests on each card for ten seconds, then slides to the next one", () => {
    const { container } = renderCarousel();
    const restingTransform = activeSlot(container)?.style.transform;

    // Completely still while resting.
    wait(9_500);
    expect(activeCard(container)).toBe("first");
    expect(activeSlot(container)?.style.transform).toBe(restingTransform);

    // Mid-slide the card is moving, not jumping.
    wait(800);
    expect(activeSlot(container)?.style.transform).not.toBe(restingTransform);

    wait(1_000);
    expect(activeCard(container)).toBe("second");
    expect(activeSlot(container)?.style.transform).toBe(restingTransform);

    wait(11_000);
    expect(activeCard(container)).toBe("third");

    // It goes round instead of stopping at the end.
    wait(11_000);
    expect(activeCard(container)).toBe("first");
  });

  it("finishes the slide on time on a screen that only draws a few frames a second", () => {
    vi.useRealTimers();
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"],
    });
    let frame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const { container } = renderCarousel();

    // Draw one frame every 500 ms.
    for (let elapsed = 500; elapsed <= 11_500; elapsed += 500) {
      act(() => {
        vi.advanceTimersByTime(500);
        frame?.(performance.now());
      });
    }
    expect(activeCard(container)).toBe("second");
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

  it("restarts the ten-second rest after the viewer scrolls by hand", () => {
    const { container } = renderCarousel();
    wait(6_000);
    fireEvent.wheel(screen.getByRole("region", { name: "Showcase" }), { deltaY: 1 });

    // Ten seconds after the start, but only six after the scroll: still resting.
    wait(6_000);
    expect(activeCard(container)).toBe("first");

    wait(6_000);
    expect(activeCard(container)).toBe("second");
  });
});
