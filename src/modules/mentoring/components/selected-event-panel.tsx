"use client";

import {
  CalendarClock,
  CalendarDays,
  Clock3,
  ExternalLink,
  UserRound,
} from "lucide-react";
import { Badge, Button } from "@/shared/components";
import type { AvailabilityCalendarEvent } from "./availability-calendar.types";
import {
  formatDate,
  formatMentorIdentity,
  formatTime,
  getCalendarEventStatusTone,
  getMeetingDisplayStatus,
  getSlotStatusTone,
} from "./availability-calendar.utils";
import { GoogleCalendarSyncNote } from "./google-calendar-sync-note";
import { MeetingConfirmationStatus } from "./meeting-confirmation-status";

export function SelectedEventPanel({
  event,
  onViewSlotDetails,
}: {
  event: AvailabilityCalendarEvent | null;
  onViewSlotDetails: () => void;
}) {
  if (!event) {
    return (
      <section className="grid min-w-0 gap-4 p-4 min-[761px]:p-5">
        <div className="grid gap-2 py-2 text-sm text-muted">
          <CalendarClock className="text-brand-primary" size={20} />
          <strong className="text-foreground">No event selected</strong>
          <p className="m-0 leading-relaxed">
            Select an availability slot or booked meeting to see its details.
          </p>
        </div>
      </section>
    );
  }

  if (event.kind === "MEETING") {
    const { meeting } = event;

    return (
      <section className="grid min-w-0 gap-4 p-4 min-[761px]:p-5">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="grid min-w-0 gap-1">
            <span className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
              Booked meeting
            </span>
            <h2 className="m-0 break-words text-base font-bold text-foreground">
              {meeting.groupName}
            </h2>
            <span className="text-xs text-muted">{meeting.groupNo}</span>
          </div>
          <Badge tone={getCalendarEventStatusTone(meeting.status)}>
            {getMeetingDisplayStatus(meeting)}
          </Badge>
        </div>

        <div className="grid gap-2 text-sm text-muted">
          <div className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 shrink-0" size={16} />
            <span>{formatDate(meeting.startAt)}</span>
          </div>
          <div className="flex items-start gap-2">
            <Clock3 className="mt-0.5 shrink-0" size={16} />
            <span>
              {formatTime(meeting.startAt)} – {formatTime(meeting.endAt)}
            </span>
          </div>
          <div className="flex min-w-0 items-start gap-2">
            <UserRound className="mt-0.5 shrink-0" size={16} />
            <span className="break-words">
              Mentor:{" "}
              <strong className="font-medium text-foreground">
                {formatMentorIdentity(meeting)}
              </strong>
            </span>
          </div>
          <p className="m-0 text-sm text-muted">
            Booked by{" "}
            <strong className="font-medium text-foreground">
              {meeting.bookedByStudentName}
            </strong>{" "}
            ({meeting.bookedByStudentCode})
          </p>
        </div>

        <MeetingConfirmationStatus meeting={meeting} />
        <GoogleCalendarSyncNote meeting={meeting} />

        {meeting.meetLink && <a
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium !text-brand-primary transition-colors hover:bg-background hover:!text-brand-primary-hover"
          href={meeting.meetLink}
          rel="noreferrer"
          target="_blank"
        >
          <ExternalLink aria-hidden="true" size={15} />
          Open Google Meet
        </a>}

      </section>
    );
  }

  const { slot } = event;

  return (
    <section className="grid min-w-0 gap-4 p-4 min-[761px]:p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <span className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
            Availability slot
          </span>
          <h2 className="m-0 break-words text-base font-bold text-foreground">
            {slot.note || "Availability slot"}
          </h2>
        </div>
        <Badge tone={getSlotStatusTone(slot.status)}>{slot.status}</Badge>
      </div>

      <div className="grid gap-2 text-sm text-muted">
        <div className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 shrink-0" size={16} />
          <span>{formatDate(slot.startAt)}</span>
        </div>
        <div className="flex items-start gap-2">
          <Clock3 className="mt-0.5 shrink-0" size={16} />
          <span>
            {formatTime(slot.startAt)} – {formatTime(slot.endAt)}
          </span>
        </div>
      </div>

      {slot.note && (
        <p className="m-0 rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground">
          {slot.note}
        </p>
      )}

      <Button onClick={onViewSlotDetails} size="sm" variant="secondary">
        Open details
      </Button>
    </section>
  );
}
