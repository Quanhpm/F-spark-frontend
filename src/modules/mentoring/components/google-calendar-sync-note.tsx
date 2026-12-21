import { CalendarCheck2, CalendarClock, TriangleAlert } from "lucide-react";

import type { MentorMeetingDto } from "../types";

/** How a meeting stands with the mentor's Google Calendar; nothing when it is not pushed. */
export function GoogleCalendarSyncNote({ meeting }: { meeting: MentorMeetingDto }) {
  const status = meeting.googleSyncStatus;
  if (!status || status === "NONE") {
    return null;
  }
  if (status === "SYNCED") {
    return meeting.status === "CANCELED" ? null : (
      <p className="m-0 flex items-center gap-1.5 text-xs text-green-800">
        <CalendarCheck2 aria-hidden="true" size={14} />
        Added to Google Calendar
      </p>
    );
  }
  if (status === "PENDING") {
    return (
      <p className="m-0 flex items-center gap-1.5 text-xs text-muted">
        <CalendarClock aria-hidden="true" size={14} />
        Syncing with Google Calendar...
      </p>
    );
  }
  return (
    <p className="m-0 flex items-center gap-1.5 text-xs text-red-700">
      <TriangleAlert aria-hidden="true" size={14} />
      Google Calendar sync failed
    </p>
  );
}
