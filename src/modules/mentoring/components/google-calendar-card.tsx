"use client";

import { useState } from "react";
import { CalendarCheck2, CalendarPlus, TriangleAlert } from "lucide-react";

import { Button, Card } from "@/shared/components";

import {
  useConnectGoogleCalendar,
  useDisconnectGoogleCalendar,
  useGoogleCalendarStatus,
} from "../hooks";
import { getErrorMessage } from "./availability-calendar.utils";
import { ConfirmDialog } from "./confirm-dialog";

/** Lets a mentor connect Google Calendar; hidden while the server has the feature off. */
export function GoogleCalendarCard() {
  const statusQuery = useGoogleCalendarStatus();
  const connectMutation = useConnectGoogleCalendar();
  const disconnectMutation = useDisconnectGoogleCalendar();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const status = statusQuery.data?.data;

  if (!status?.enabled) {
    return null;
  }

  const broken = status.connected && Boolean(status.lastError);
  const connectError = connectMutation.isError ? getErrorMessage(connectMutation.error) : null;

  return (
    <Card className="flex flex-wrap items-center gap-3 p-4 min-[761px]:px-5">
      <span
        aria-hidden="true"
        className={
          broken
            ? "grid size-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700"
            : status.connected
              ? "grid size-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800"
              : "grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-muted"
        }
      >
        {broken ? <TriangleAlert size={18} /> : status.connected ? <CalendarCheck2 size={18} /> : <CalendarPlus size={18} />}
      </span>
      <div className="grid min-w-0 flex-1 basis-[240px] gap-0.5">
        <strong className="text-sm text-foreground">
          {broken
            ? "Google Calendar needs reconnecting"
            : status.connected
              ? "Google Calendar connected"
              : "Google Calendar"}
        </strong>
        <p className="m-0 text-sm text-muted">
          {broken
            ? status.lastError
            : status.connected
              ? `Booked meetings are added to ${status.googleEmail ?? "your Google Calendar"}, with the group invited.`
              : "Add booked meetings to your Google Calendar, invite the group and create the Meet link automatically."}
        </p>
        {connectError && <p className="m-0 text-sm text-red-700">{connectError}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {(!status.connected || broken) && (
          <Button
            disabled={connectMutation.isPending}
            onClick={() => connectMutation.mutate()}
            size="sm"
          >
            {connectMutation.isPending
              ? "Opening Google..."
              : broken
                ? "Reconnect"
                : "Connect Google Calendar"}
          </Button>
        )}
        {status.connected && (
          <Button onClick={() => setConfirmDisconnect(true)} size="sm" variant="secondary">
            Disconnect
          </Button>
        )}
      </div>

      {confirmDisconnect && (
        <ConfirmDialog
          action={{
            confirmLabel: "Disconnect",
            description:
              "New bookings will no longer be added to Google Calendar. Events already created stay in your calendar.",
            onConfirm: () => disconnectMutation.mutateAsync(),
            title: "Disconnect Google Calendar",
          }}
          onClose={() => setConfirmDisconnect(false)}
        />
      )}
    </Card>
  );
}
