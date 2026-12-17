"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";

import { cn } from "@/shared/lib";

import type { RoomSlotDto } from "../types";
import { shortTime, weekDays } from "../utils/week";

type RoomWeekGridProps = {
  /** Shown in a day's header, e.g. the admin's "Add slot". */
  dayAction?: (dayIso: string) => ReactNode;
  /** What clicking an available slot does, shown on hover: "Book" for staff, "Edit" for the admin. */
  availableHint?: string;
  onSlotClick: (slot: RoomSlotDto) => void;
  /** Whether a slot can be clicked; past available slots usually cannot. */
  isSlotEnabled?: (slot: RoomSlotDto) => boolean;
  slots: RoomSlotDto[];
  todayIso: string;
  weekStart: string;
};

type Day = ReturnType<typeof weekDays>[number];

const COMPACT_QUERY = "(max-width: 767px)";

function subscribeCompact(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const query = window.matchMedia(COMPACT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isCompactNow() {
  return typeof window.matchMedia === "function" && window.matchMedia(COMPACT_QUERY).matches;
}

/** Phones show one day at a time; wider screens the whole week as a timetable. */
function useCompactLayout() {
  return useSyncExternalStore(subscribeCompact, isCompactNow, () => false);
}

function timeRange(slot: RoomSlotDto) {
  return `${shortTime(slot.startTime)}–${shortTime(slot.endTime)}`;
}

/**
 * The timetable rows: one per start time. A row is labelled with the time range most of its
 * slots use; a slot the admin moved to another end time shows its own range in its cell.
 */
function timetableRows(slots: RoomSlotDto[]) {
  const byStart = new Map<string, RoomSlotDto[]>();
  for (const slot of slots) {
    const start = shortTime(slot.startTime);
    byStart.set(start, [...(byStart.get(start) ?? []), slot]);
  }
  return [...byStart.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([start, rowSlots]) => {
      const ends = new Map<string, number>();
      for (const slot of rowSlots) {
        const end = shortTime(slot.endTime);
        ends.set(end, (ends.get(end) ?? 0) + 1);
      }
      const end = [...ends.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
      return { end, label: `${start}–${end}`, slots: rowSlots, start };
    });
}

function weekCounts(slots: RoomSlotDto[]) {
  return {
    available: slots.filter((slot) => slot.status === "AVAILABLE" && !slot.past).length,
    booked: slots.filter((slot) => slot.status === "BOOKED").length,
    past: slots.filter((slot) => slot.status === "AVAILABLE" && slot.past).length,
  };
}

const PAST_PATTERN = "bg-[repeating-linear-gradient(135deg,#f1f1f1_0_6px,#ffffff_6px_12px)]";

type SlotCellProps = {
  availableHint: string;
  day: Day;
  enabled: boolean;
  onClick: () => void;
  /** The cell's own time, shown when it differs from its row or when there is no row label. */
  showTime: boolean;
  slot: RoomSlotDto;
  tall?: boolean;
};

function SlotCell({ availableHint, day, enabled, onClick, showTime, slot, tall }: SlotCellProps) {
  const booked = slot.status === "BOOKED";
  const time = timeRange(slot);
  const pastLook = slot.past;

  return (
    <button
      aria-label={`${day.label} ${time} ${booked ? "booked" : "available"}`}
      className={cn(
        "group flex w-full min-w-0 flex-col justify-center rounded-lg border px-2.5 text-left text-xs transition-colors",
        tall ? "min-h-[60px] py-2" : "min-h-[54px] py-1.5",
        booked &&
          (pastLook
            ? "border-[#e8d5cc] bg-[#f7efeb] text-[#8a5a48]"
            : "border-[#f3a383] bg-[#fdebe3] text-[#7a2a0c] hover:border-brand-primary hover:bg-[#fbdccf]"),
        !booked &&
          (pastLook
            ? cn("border-border text-muted", PAST_PATTERN)
            : "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-[inset_3px_0_0_#10b981] hover:border-emerald-500 hover:bg-emerald-100"),
        !enabled && "cursor-not-allowed",
      )}
      disabled={!enabled}
      onClick={onClick}
      title={booked ? (slot.bookedFor ?? "Booked") : undefined}
      type="button"
    >
      {showTime && <span className="text-xs font-semibold">{time}</span>}
      {booked ? (
        <>
          <span className="truncate text-[13px] font-semibold">{slot.bookedFor || "Booked"}</span>
          {slot.note && <span className="truncate text-[11px] opacity-80">{slot.note}</span>}
        </>
      ) : pastLook ? (
        <span className="text-xs text-muted">Past</span>
      ) : (
        <>
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-emerald-500" />
            Available
          </span>
          <span className="text-[11px] font-medium text-emerald-600 group-hover:underline">
            + {availableHint}
          </span>
        </>
      )}
    </button>
  );
}

function Summary({ slots }: { slots: RoomSlotDto[] }) {
  const counts = weekCounts(slots);
  const tiles = [
    { label: "Available", swatch: "border border-emerald-400 bg-emerald-100", tone: "text-emerald-700", value: counts.available },
    { label: "Booked", swatch: "border border-[#f3a383] bg-[#fdebe3]", tone: "text-brand-primary", value: counts.booked },
    { label: "Past", swatch: cn("border border-border", PAST_PATTERN), tone: "text-muted", value: counts.past },
  ];
  return (
    <div aria-label="Week summary" className="grid grid-cols-3 gap-2 sm:max-w-[480px]" role="group">
      {tiles.map((tile) => (
        <div className="grid gap-0.5 rounded-xl bg-background px-3 py-2" key={tile.label}>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className={cn("size-2.5 rounded-[3px]", tile.swatch)} />
            {tile.label}
          </span>
          <strong className={cn("text-xl font-semibold", tile.tone)}>{tile.value}</strong>
        </div>
      ))}
    </div>
  );
}

/** Monday to Saturday as a timetable: a row per time, a column per day. Booked slots stand out. */
export function RoomWeekGrid({
  availableHint = "Book",
  dayAction,
  isSlotEnabled,
  onSlotClick,
  slots,
  todayIso,
  weekStart,
}: RoomWeekGridProps) {
  const compact = useCompactLayout();
  const days = weekDays(weekStart);
  const enabledOf = (slot: RoomSlotDto) => (isSlotEnabled ? isSlotEnabled(slot) : true);

  return (
    <div className="grid gap-4">
      <Summary slots={slots} />
      {compact ? (
        <DayList
          availableHint={availableHint}
          dayAction={dayAction}
          days={days}
          enabledOf={enabledOf}
          onSlotClick={onSlotClick}
          slots={slots}
          todayIso={todayIso}
        />
      ) : (
        <Timetable
          availableHint={availableHint}
          dayAction={dayAction}
          days={days}
          enabledOf={enabledOf}
          onSlotClick={onSlotClick}
          slots={slots}
          todayIso={todayIso}
        />
      )}
    </div>
  );
}

type LayoutProps = {
  availableHint: string;
  dayAction?: (dayIso: string) => ReactNode;
  days: Day[];
  enabledOf: (slot: RoomSlotDto) => boolean;
  onSlotClick: (slot: RoomSlotDto) => void;
  slots: RoomSlotDto[];
  todayIso: string;
};

function Timetable({ availableHint, dayAction, days, enabledOf, onSlotClick, slots, todayIso }: LayoutProps) {
  const rows = timetableRows(slots);
  const columns = "grid-cols-[64px_repeat(6,minmax(0,1fr))]";

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[680px] gap-1.5" role="table" aria-label="Week timetable">
        <div className={cn("grid gap-1.5", columns)} role="row">
          <span role="columnheader" />
          {days.map((day) => {
            const isToday = day.iso === todayIso;
            const empty = !slots.some((slot) => slot.slotDate === day.iso);
            return (
              <div
                aria-label={`${day.label} ${day.short}`}
                className={cn(
                  "flex min-w-0 items-start justify-between gap-1 border-b-2 px-1 pb-1.5",
                  isToday ? "border-brand-primary" : "border-transparent",
                )}
                key={day.iso}
                role="columnheader"
              >
                <span className="grid leading-tight">
                  <strong className={cn("text-sm", isToday ? "text-brand-primary" : "text-foreground")}>{day.label}</strong>
                  <span className={cn("text-xs", isToday ? "font-semibold text-brand-primary" : "text-muted")}>
                    {isToday ? `Today · ${day.short}` : empty ? `${day.short} · No slots` : day.short}
                  </span>
                </span>
                {dayAction?.(day.iso)}
              </div>
            );
          })}
        </div>
        {rows.map((row) => (
          <div className={cn("grid gap-1.5", columns)} key={row.start} role="row">
            <span className="grid content-center pr-1 text-right text-xs leading-tight text-muted" role="rowheader">
              <span className="font-semibold text-foreground">{row.start}</span>
              <span>{row.end}</span>
            </span>
            {days.map((day) => {
              const slot = row.slots.find((item) => item.slotDate === day.iso);
              return (
                <div className={cn("min-w-0 rounded-lg", day.iso === todayIso && "bg-[#fff4ef]")} key={day.iso} role="cell">
                  {slot ? (
                    <SlotCell
                      availableHint={availableHint}
                      day={day}
                      enabled={enabledOf(slot)}
                      onClick={() => onSlotClick(slot)}
                      showTime={timeRange(slot) !== row.label}
                      slot={slot}
                    />
                  ) : (
                    <div className="min-h-[54px]" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted">No slots this week.</p>}
      </div>
    </div>
  );
}

function DayList({ availableHint, dayAction, days, enabledOf, onSlotClick, slots, todayIso }: LayoutProps) {
  const [pickedIso, setPickedIso] = useState<string | null>(null);
  // The picked day if it is in this week, otherwise today, otherwise Monday.
  const selectedIso = days.some((day) => day.iso === pickedIso)
    ? (pickedIso as string)
    : (days.find((day) => day.iso === todayIso)?.iso ?? days[0].iso);
  const selectedDay = days.find((day) => day.iso === selectedIso) ?? days[0];
  const daySlots = slots
    .filter((slot) => slot.slotDate === selectedIso)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="grid gap-3">
      <div aria-label="Day" className="grid grid-cols-6 gap-1" role="group">
        {days.map((day) => {
          const selected = day.iso === selectedIso;
          const free = slots.filter((slot) => slot.slotDate === day.iso && slot.status === "AVAILABLE" && !slot.past).length;
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "grid justify-items-center gap-0.5 rounded-lg border px-1 py-1.5 text-xs",
                selected ? "border-foreground bg-foreground text-surface" : "border-border bg-surface text-foreground",
                day.iso === todayIso && !selected && "border-brand-primary",
              )}
              key={day.iso}
              onClick={() => setPickedIso(day.iso)}
              type="button"
            >
              <strong>{day.label}</strong>
              <span className={selected ? "text-surface/80" : "text-muted"}>{day.short.slice(0, 2)}</span>
              <span className={cn("text-[11px]", selected ? "text-surface" : "text-emerald-700")}>{free} free</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-sm text-foreground">
          {selectedDay.label} {selectedDay.short}
          {selectedIso === todayIso && <span className="ml-1.5 text-brand-primary">· Today</span>}
        </strong>
        {dayAction?.(selectedIso)}
      </div>
      {daySlots.length === 0 ? (
        <p className="rounded-lg bg-background py-6 text-center text-sm text-muted">No slots on this day.</p>
      ) : (
        <div className="grid gap-2">
          {daySlots.map((slot) => (
            <SlotCell
              availableHint={availableHint}
              day={selectedDay}
              enabled={enabledOf(slot)}
              key={slot.id}
              onClick={() => onSlotClick(slot)}
              showTime
              slot={slot}
              tall
            />
          ))}
        </div>
      )}
    </div>
  );
}
