"use client";

import type {
  CSSProperties,
  KeyboardEvent,
  ReactNode,
  TouchEvent,
  WheelEvent,
} from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type CarouselItem = { id: string };

type VerticalCarouselProps<T extends CarouselItem> = {
  /** Milliseconds each card rests before sliding to the next; omit to stay still. */
  autoScrollMsPerCard?: number;
  emptyState: ReactNode;
  hasMoreItems?: boolean;
  items: T[];
  label: string;
  onApproachingEnd?: (activeIndex: number) => void;
  onSelect: (item: T) => void;
  paused?: boolean;
  renderItem: (
    item: T,
    active: boolean,
    selectItem: () => void,
  ) => ReactNode;
  resetKey?: string;
};

// How long the slide from one card to the next takes.
const SLIDE_DURATION_MS = 900;
const FIVE_SLOT_OFFSETS = [-2, -1, 0, 1, 2] as const;
const THREE_SLOT_OFFSETS = [-1, 0, 1] as const;
const ONE_SLOT_OFFSET = [0] as const;

function modulo(value: number, length: number) {
  if (length <= 0) return 0;
  return ((value % length) + length) % length;
}

function getSlotOffsets(itemCount: number): readonly number[] {
  if (itemCount <= 1) return ONE_SLOT_OFFSET;
  if (itemCount <= 3) return THREE_SLOT_OFFSETS;
  return FIVE_SLOT_OFFSETS;
}

function getItemStyle(distance: number): CSSProperties {
  const absoluteDistance = Math.abs(distance);

  return {
    opacity: Math.max(0, Math.min(1, 1 - absoluteDistance * 0.56)),
    transform: `translateY(calc(-50% + ${distance * 92}%)) scale(${Math.max(0.72, 1 - absoluteDistance * 0.16)})`,
    zIndex: 10 - Math.round(absoluteDistance),
  };
}

export function VerticalCarousel<T extends CarouselItem>({
  autoScrollMsPerCard,
  emptyState,
  hasMoreItems = false,
  items,
  label,
  onApproachingEnd,
  onSelect,
  paused = false,
  renderItem,
  resetKey = "",
}: VerticalCarouselProps<T>) {
  const [anchorIndex, setAnchorIndex] = useState(0);
  const anchorIndexRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const hasMoreItemsRef = useRef(hasMoreItems);
  const itemCountRef = useRef(items.length);
  const positionRef = useRef(0);
  const previousItemsRef = useRef(items);
  const restStartedAtRef = useRef(Number.NEGATIVE_INFINITY);
  const slideFrameRef = useRef<number | null>(null);
  const previousResetKeyRef = useRef(resetKey);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const touchStartPositionRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const velocityRef = useRef(0);
  const slotOffsets = getSlotOffsets(items.length);
  const activeIndex = modulo(anchorIndex, items.length);
  const canAutoScroll =
    Boolean(autoScrollMsPerCard) && !paused && items.length > 1;

  const setSlotsWillChange = useCallback((value: string) => {
    slotRefs.current.forEach((slot) => {
      if (slot) slot.style.willChange = value;
    });
  }, []);

  const applySlotStyles = useCallback(
    (position: number, renderedAnchor: number) => {
      slotOffsets.forEach((offset, slotIndex) => {
        const slot = slotRefs.current[slotIndex];
        if (!slot) return;

        const style = getItemStyle(renderedAnchor + offset - position);
        slot.style.opacity = String(style.opacity);
        slot.style.transform = String(style.transform);
        slot.style.zIndex = String(style.zIndex);
      });
    },
    [slotOffsets],
  );

  const stopMomentum = useCallback(() => {
    if (slideFrameRef.current !== null) {
      window.cancelAnimationFrame(slideFrameRef.current);
      slideFrameRef.current = null;
    }
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    velocityRef.current = 0;
    setSlotsWillChange("");
  }, [setSlotsWillChange]);

  const updatePosition = useCallback(
    (nextPosition: number) => {
      positionRef.current = nextPosition;
      const nextAnchor = Math.round(nextPosition);

      if (nextAnchor !== anchorIndexRef.current) {
        anchorIndexRef.current = nextAnchor;
        setAnchorIndex(nextAnchor);
        return;
      }

      applySlotStyles(nextPosition, anchorIndexRef.current);
    },
    [applySlotStyles],
  );

  function startMomentum() {
    if (animationFrameRef.current !== null || items.length <= 1) return;
    setSlotsWillChange("transform, opacity");

    function animate() {
      if (Math.abs(velocityRef.current) < 0.0005) {
        velocityRef.current = 0;
        animationFrameRef.current = null;
        setSlotsWillChange("");
        return;
      }

      updatePosition(positionRef.current + velocityRef.current);
      velocityRef.current *= 0.89;
      animationFrameRef.current = window.requestAnimationFrame(animate);
    }

    animationFrameRef.current = window.requestAnimationFrame(animate);
  }

  function addVelocity(impulse: number) {
    if (items.length <= 1) return;

    velocityRef.current = Math.max(
      -0.34,
      Math.min(0.34, velocityRef.current + impulse),
    );
    startMomentum();
  }

  useLayoutEffect(() => {
    hasMoreItemsRef.current = hasMoreItems;
    itemCountRef.current = items.length;
  }, [hasMoreItems, items.length]);

  useLayoutEffect(() => {
    const previousItems = previousItemsRef.current;
    const activeItem =
      previousItems[
        modulo(anchorIndexRef.current, previousItems.length)
      ];
    const resetRequested = previousResetKeyRef.current !== resetKey;
    const isAppendOrSame =
      !resetRequested &&
      items.length >= previousItems.length &&
      previousItems.every((item, index) => items[index]?.id === item.id);
    const preservedIndex =
      isAppendOrSame && activeItem
        ? items.findIndex((item) => item.id === activeItem.id)
        : -1;
    const nextIndex = preservedIndex >= 0 ? preservedIndex : 0;
    const canAppendWithoutRepositioning =
      preservedIndex === anchorIndexRef.current &&
      anchorIndexRef.current >= 0 &&
      anchorIndexRef.current < previousItems.length;

    previousItemsRef.current = items;
    previousResetKeyRef.current = resetKey;
    if (canAppendWithoutRepositioning) return;

    stopMomentum();
    positionRef.current = nextIndex;
    anchorIndexRef.current = nextIndex;
    setAnchorIndex(nextIndex);
  }, [items, resetKey, stopMomentum]);

  useLayoutEffect(() => {
    applySlotStyles(positionRef.current, anchorIndex);
  }, [anchorIndex, applySlotStyles]);

  useEffect(() => {
    return () => stopMomentum();
  }, [stopMomentum]);

  useEffect(() => {
    if (!paused) return;

    const currentAnchor = anchorIndexRef.current;
    stopMomentum();
    positionRef.current = currentAnchor;
    applySlotStyles(currentAnchor, currentAnchor);
  }, [applySlotStyles, paused, stopMomentum]);

  useEffect(() => {
    if (items.length === 0 || !onApproachingEnd) return;
    onApproachingEnd(activeIndex);
  }, [activeIndex, items.length, onApproachingEnd]);

  useEffect(() => {
    if (!canAutoScroll || !autoScrollMsPerCard) return;

    // Each card rests for the full interval, counted again after a slide or a manual scroll.
    restStartedAtRef.current = performance.now();

    function slideToNextCard() {
      const itemCount = itemCountRef.current;
      const from = positionRef.current;
      const target = Math.round(from) + 1;
      // While the next page is still loading, rest on the last loaded card.
      if (hasMoreItemsRef.current && modulo(Math.round(from), itemCount) === itemCount - 1) {
        return;
      }

      const startedAt = performance.now();
      setSlotsWillChange("transform, opacity");
      function step(now: number) {
        const progress = Math.min(1, Math.max(0, now - startedAt) / SLIDE_DURATION_MS);
        const eased = 1 - (1 - progress) ** 3;
        updatePosition(from + (target - from) * eased);
        if (progress < 1) {
          slideFrameRef.current = window.requestAnimationFrame(step);
          return;
        }
        slideFrameRef.current = null;
        restStartedAtRef.current = performance.now();
        setSlotsWillChange("");
      }
      slideFrameRef.current = window.requestAnimationFrame(step);
    }

    const timer = window.setInterval(() => {
      const busy =
        slideFrameRef.current !== null ||
        animationFrameRef.current !== null ||
        touchStartYRef.current !== null;
      if (!busy && performance.now() - restStartedAtRef.current >= autoScrollMsPerCard) {
        slideToNextCard();
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [autoScrollMsPerCard, canAutoScroll, setSlotsWillChange, updatePosition]);

  function markManualInteraction() {
    restStartedAtRef.current = performance.now();
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    if (items.length <= 1 || Math.abs(event.deltaY) < 0.5) return;

    event.preventDefault();
    markManualInteraction();
    const pixelDelta =
      event.deltaMode === 1
        ? event.deltaY * 16
        : event.deltaMode === 2
          ? event.deltaY * window.innerHeight
          : event.deltaY;
    addVelocity(Math.max(-0.18, Math.min(0.18, pixelDelta * 0.0012)));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      markManualInteraction();
      addVelocity(0.12);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      markManualInteraction();
      addVelocity(-0.12);
    } else if (
      (event.key === "Enter" || event.key === " ") &&
      event.target === event.currentTarget
    ) {
      const item = items[modulo(anchorIndexRef.current, items.length)];
      if (!item) return;
      event.preventDefault();
      onSelect(item);
    }
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    markManualInteraction();
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
    touchStartPositionRef.current = positionRef.current;
    stopMomentum();
    setSlotsWillChange("transform, opacity");
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    const startY = touchStartYRef.current;
    const currentY = event.touches[0]?.clientY;
    if (startY === null || currentY === undefined) return;

    event.preventDefault();
    updatePosition(
      touchStartPositionRef.current + (startY - currentY) / 260,
    );
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startY = touchStartYRef.current;
    const endY = event.changedTouches[0]?.clientY;
    touchStartYRef.current = null;
    setSlotsWillChange("");
    markManualInteraction();
    if (startY === null || endY === undefined) return;

    const distance = startY - endY;
    if (Math.abs(distance) >= 16) addVelocity(distance * 0.0008);
  }

  if (items.length === 0) return emptyState;

  return (
    <div
      aria-label={label}
      className="relative min-h-0 touch-none overflow-hidden outline-none focus-visible:rounded-2xl focus-visible:shadow-[0_0_0_4px_rgba(237,161,47,0.16)]"
      onKeyDown={handleKeyDown}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      onTouchStart={handleTouchStart}
      onWheel={handleWheel}
      role="region"
      tabIndex={0}
    >
      {slotOffsets.map((offset, slotIndex) => {
        const item = items[modulo(anchorIndex + offset, items.length)];
        const active = offset === 0;
        if (!item) return null;

        return (
          <div
            aria-hidden={!active}
            className={
              active
                ? "pointer-events-auto absolute inset-x-0 top-1/2"
                : "pointer-events-none absolute inset-x-0 top-1/2"
            }
            key={offset}
            ref={(element) => {
              slotRefs.current[slotIndex] = element;
            }}
            style={getItemStyle(offset)}
          >
            {renderItem(item, active, () => onSelect(item))}
          </div>
        );
      })}
    </div>
  );
}
