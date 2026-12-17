"use client";

import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

import type { RoomSlotDto } from "../types";
import { shortTime, weekDays } from "../utils/week";

type RoomWeekGridProps = {
  /** Shown under a day's slots, e.g. the admin's "Add slot". */
  dayAction?: (dayIso: string) => ReactNode;
  onSlotClick: (slot: RoomSlotDto) => void;
  /** Whether a slot can be clicked; past available slots usually cannot. */
  isSlotEnabled?: (slot: RoomSlotDto) => boolean;
  slots: RoomSlotDto[];
  todayIso: string;
  weekStart: string;
};

/** Monday to Saturday, each day listing its slots: available in green, booked in grey. */
export function RoomWeekGrid({ dayAction, isSlotEnabled, onSlotClick, slots, todayIso, weekStart }: RoomWeekGridProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {weekDays(weekStart).map((day) => {
        const daySlots = slots.filter((slot) => slot.slotDate === day.iso);
        const isToday = day.iso === todayIso;
        return (
          <section
            aria-label={`${day.label} ${day.short}`}
            className={cn(
              "grid min-w-0 content-start gap-2 rounded-xl border bg-background p-3",
              isToday ? "border-brand-primary" : "border-border",
            )}
            key={day.iso}
          >
            <header className="flex items-baseline justify-between gap-2">
              <strong className="text-sm text-foreground">{day.label}</strong>
              <span className={cn("text-xs", isToday ? "font-semibold text-brand-primary" : "text-muted")}>
                {isToday ? `Today · ${day.short}` : day.short}
              </span>
            </header>
            {daySlots.length === 0 && <p className="py-2 text-xs text-muted">No slots</p>}
            {daySlots.map((slot) => {
              const booked = slot.status === "BOOKED";
              const enabled = isSlotEnabled ? isSlotEnabled(slot) : true;
              const time = `${shortTime(slot.startTime)}–${shortTime(slot.endTime)}`;
              return (
                <button
                  aria-label={`${day.label} ${time} ${booked ? "booked" : "available"}`}
                  className={cn(
                    "grid gap-0.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    booked
                      ? "border-border bg-[#eef0f3] text-foreground hover:bg-[#e4e7ec]"
                      : "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
                    slot.past && "opacity-55",
                    !enabled && "cursor-not-allowed hover:bg-emerald-50",
                  )}
                  disabled={!enabled}
                  key={slot.id}
                  onClick={() => onSlotClick(slot)}
                  type="button"
                >
                  <span className="font-semibold">{time}</span>
                  <span className="truncate text-xs">
                    {booked ? slot.bookedFor || "Booked" : "Available"}
                  </span>
                </button>
              );
            })}
            {dayAction?.(day.iso)}
          </section>
        );
      })}
    </div>
  );
}
