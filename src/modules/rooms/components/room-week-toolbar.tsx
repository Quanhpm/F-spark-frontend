"use client";

import type { ReactNode } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button, Select } from "@/shared/components";

import type { RoomDto } from "../types";
import { addDays, weekLabel } from "../utils/week";

type RoomWeekToolbarProps = {
  actions?: ReactNode;
  currentWeekStart: string;
  onRoomChange: (roomId: number) => void;
  onWeekChange: (weekStart: string) => void;
  roomId: number | null;
  rooms: RoomDto[];
  weekStart: string;
};

function roomName(room: RoomDto) {
  return `Room ${room.roomNumber}${room.active ? "" : " (off)"}`;
}

export function RoomWeekToolbar({
  actions,
  currentWeekStart,
  onRoomChange,
  onWeekChange,
  roomId,
  rooms,
  weekStart,
}: RoomWeekToolbarProps) {
  const fullLabel = weekLabel(weekStart);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        aria-label="Room"
        fieldClassName="w-full sm:w-[220px]"
        onChange={(event) => onRoomChange(Number(event.target.value))}
        shellClassName="h-10"
        value={roomId === null ? "" : String(roomId)}
      >
        {rooms.map((room) => (
          <option key={room.id} value={String(room.id)}>
            {roomName(room)}
          </option>
        ))}
      </Select>
      <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
        <Button aria-label="Previous week" onClick={() => onWeekChange(addDays(weekStart, -7))} size="sm" variant="secondary">
          <ChevronLeft size={16} />
        </Button>
        <span className="whitespace-nowrap text-center text-sm font-semibold text-foreground sm:min-w-[150px]">
          {fullLabel.slice(0, -5)}
          {/* The year only on wider screens, so the week controls fit one line on a phone. */}
          <span className="hidden sm:inline">{fullLabel.slice(-5)}</span>
        </span>
        <Button aria-label="Next week" onClick={() => onWeekChange(addDays(weekStart, 7))} size="sm" variant="secondary">
          <ChevronRight size={16} />
        </Button>
        {weekStart !== currentWeekStart && (
          <Button className="shrink-0 whitespace-nowrap" onClick={() => onWeekChange(currentWeekStart)} size="sm" variant="ghost">
            This week
          </Button>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
