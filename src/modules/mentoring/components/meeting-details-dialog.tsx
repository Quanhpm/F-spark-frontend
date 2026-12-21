"use client";

import { useRef, useState } from "react";
import { Clock3, ExternalLink, XCircle } from "lucide-react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Badge,
  Button,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";

import { useCancelMeeting } from "../hooks";
import type { MentorMeetingDto } from "../types";
import {
  formatDate,
  formatDateTime,
  formatMentorIdentity,
  formatTime,
  getCalendarEventStatusTone,
  getMeetingDisplayStatus,
} from "./availability-calendar.utils";
import { GoogleCalendarSyncNote } from "./google-calendar-sync-note";
import { MeetingConfirmationStatus } from "./meeting-confirmation-status";

/** A booked meeting opened from the mentor's own availability calendar. */
export function MeetingDetailsDialog({
  meeting,
  onClose,
}: {
  meeting: MentorMeetingDto;
  onClose: () => void;
}) {
  const cancelMutation = useCancelMeeting();
  const [canceling, setCanceling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const canceled = useRef(false);
  const canCancel = meeting.status === "SCHEDULED";

  if (canceling) {
    return (
      <ActionConfirmDialog
        confirmDisabled={!cancelReason.trim()}
        confirmLabel="Cancel meeting"
        description={`Cancel the meeting for ${meeting.groupName} scheduled on ${formatDateTime(meeting.startAt)}? The group is notified and the Google Calendar event is removed.`}
        onClose={() => {
          if (canceled.current) {
            onClose();
            return;
          }
          setCancelReason("");
          setCanceling(false);
        }}
        onConfirm={async () => {
          await cancelMutation.mutateAsync({
            groupId: meeting.groupId,
            meetingId: meeting.id,
            reason: cancelReason.trim(),
          });
          canceled.current = true;
          toast.success("Meeting canceled.");
        }}
        pendingLabel="Canceling..."
        title="Cancel mentor meeting?"
        tone="danger"
      >
        <TextInput
          autoFocus
          id="calendar-meeting-cancel-reason"
          label="Cancellation reason"
          maxLength={500}
          onChange={(event) => setCancelReason(event.target.value)}
          placeholder="Enter a reason for canceling this meeting"
          required
          value={cancelReason}
        />
      </ActionConfirmDialog>
    );
  }

  const details = [
    { label: "Group", value: `${meeting.groupName} · ${meeting.groupNo}` },
    { label: "Mentor", value: formatMentorIdentity(meeting) },
    {
      label: "Booked by",
      value: `${meeting.bookedByStudentName} (${meeting.bookedByStudentCode})`,
    },
  ];

  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[560px]"
      closeLabel="Close meeting details"
      description={formatDate(meeting.startAt)}
      footer={
        <>
          {canCancel && (
            <Button
              icon={<XCircle size={16} />}
              onClick={() => setCanceling(true)}
              variant="danger"
            >
              Cancel meeting
            </Button>
          )}
          <Button onClick={onClose} variant="secondary">
            Close
          </Button>
        </>
      }
      onClose={onClose}
      title="Booked meeting"
    >
      <div className="grid gap-4">
        <div className="grid gap-3 rounded-xl border border-border bg-background p-4 min-[481px]:grid-cols-[minmax(0,1fr)_auto] min-[481px]:items-start">
          <div className="grid gap-1.5">
            <span className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-muted uppercase">
              <Clock3 aria-hidden="true" size={15} />
              Time
            </span>
            <strong className="text-lg text-foreground">
              {formatTime(meeting.startAt)} – {formatTime(meeting.endAt)}
            </strong>
            <GoogleCalendarSyncNote meeting={meeting} />
          </div>
          <Badge tone={getCalendarEventStatusTone(meeting.status)}>
            {getMeetingDisplayStatus(meeting)}
          </Badge>
        </div>

        <dl className="m-0 grid gap-3 min-[481px]:grid-cols-3">
          {details.map((item) => (
            <div className="grid min-w-0 gap-1" key={item.label}>
              <dt className="text-xs font-bold tracking-[0.08em] text-muted uppercase">
                {item.label}
              </dt>
              <dd className="m-0 break-words text-sm text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>

        {meeting.note && (
          <div className="grid gap-1.5">
            <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">
              Note
            </span>
            <p className="m-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-foreground">
              {meeting.note}
            </p>
          </div>
        )}

        <MeetingConfirmationStatus meeting={meeting} />

        {meeting.meetLink ? (
          <a
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-center text-sm font-medium !text-white transition-[background,box-shadow,transform] duration-[160ms] hover:bg-brand-primary-hover focus-visible:outline-0 focus-visible:shadow-[0_0_0_4px_rgba(237,161,47,0.16)] active:scale-[0.98]"
            href={meeting.meetLink}
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" size={16} />
            Open Google Meet
          </a>
        ) : meeting.status === "SCHEDULED" ? (
          <p className="m-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
            The Google Meet link is being created. Check back in a minute.
          </p>
        ) : null}
      </div>
    </ResponsiveDialog>
  );
}
