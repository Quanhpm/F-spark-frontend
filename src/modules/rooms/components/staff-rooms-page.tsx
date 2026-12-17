"use client";

import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Button,
  Card,
  CardContent,
  EmptyState,
  LoadingState,
  PageHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError } from "@/shared/lib";

import { useBookRoomSlot, useReleaseRoomSlot, useRooms, useRoomWeek } from "../hooks";
import type { RoomSlotDto } from "../types";
import { formatDateTime, mondayOf, shortTime, toIsoDate } from "../utils/week";
import { RoomWeekGrid } from "./room-week-grid";
import { RoomWeekToolbar } from "./room-week-toolbar";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export function slotTitle(slot: RoomSlotDto) {
  return `Room ${slot.roomNumber} · ${slot.slotDate.split("-").reverse().join("/")} · ${shortTime(slot.startTime)}–${shortTime(slot.endTime)}`;
}

/** Staff see which slots are available or booked, confirm a booking, or release one. */
export function StaffRoomsPage() {
  const today = new Date();
  const currentWeekStart = mondayOf(today);
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [pickedRoomId, setRoomId] = useState<number | null>(null);
  const [bookingSlot, setBookingSlot] = useState<RoomSlotDto | null>(null);
  const [viewingSlot, setViewingSlot] = useState<RoomSlotDto | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [bookedFor, setBookedFor] = useState("");
  const [note, setNote] = useState("");

  const roomsQuery = useRooms("staff");
  const rooms = roomsQuery.data?.data ?? [];
  // The picked room, or the first one until staff pick another.
  const roomId = rooms.some((room) => room.id === pickedRoomId) ? pickedRoomId : (rooms[0]?.id ?? null);
  const weekQuery = useRoomWeek("staff", roomId, weekStart);
  const bookMutation = useBookRoomSlot();
  const releaseMutation = useReleaseRoomSlot();

  function openSlot(slot: RoomSlotDto) {
    if (slot.status === "BOOKED") {
      setViewingSlot(slot);
      return;
    }
    setBookedFor("");
    setNote("");
    setBookingSlot(slot);
  }

  async function confirmBooking() {
    if (!bookingSlot) return;
    try {
      await bookMutation.mutateAsync({
        payload: { bookedFor: bookedFor.trim() || undefined, note: note.trim() || undefined },
        slotId: bookingSlot.id,
      });
      toast.success(`${slotTitle(bookingSlot)} is booked.`);
      setBookingSlot(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.error("This slot has just been booked by someone else.");
        setBookingSlot(null);
        return;
      }
      toast.error(errorMessage(error, "Unable to book this slot."));
    }
  }

  async function confirmRelease() {
    if (!viewingSlot) return;
    await releaseMutation.mutateAsync(viewingSlot.id);
    toast.success(`${slotTitle(viewingSlot)} is available again.`);
    setReleasing(false);
    setViewingSlot(null);
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        description="Pick an available slot to confirm it as booked. Click a booked slot to see who booked it or to release it."
        title="Room bookings"
      />
      <Card>
        <CardContent className="grid gap-4">
          {roomsQuery.isLoading ? (
            <LoadingState title="Loading rooms" />
          ) : roomsQuery.isError ? (
            <EmptyState description={errorMessage(roomsQuery.error, "Unable to load rooms.")} title="Unable to load" />
          ) : rooms.length === 0 ? (
            <EmptyState description="The admin has not created any room yet." title="No rooms" />
          ) : (
            <>
              <RoomWeekToolbar
                currentWeekStart={currentWeekStart}
                onRoomChange={setRoomId}
                onWeekChange={setWeekStart}
                roomId={roomId}
                rooms={rooms}
                weekStart={weekStart}
              />
              <div className="flex flex-wrap gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded border border-emerald-300 bg-emerald-50" /> Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded border border-border bg-[#eef0f3]" /> Booked
                </span>
              </div>
              {weekQuery.isLoading ? (
                <LoadingState title="Loading slots" />
              ) : weekQuery.isError ? (
                <EmptyState description={errorMessage(weekQuery.error, "Unable to load the slots.")} title="Unable to load" />
              ) : (
                <RoomWeekGrid
                  isSlotEnabled={(slot) => slot.status === "BOOKED" || !slot.past}
                  onSlotClick={openSlot}
                  slots={weekQuery.data?.data.slots ?? []}
                  todayIso={toIsoDate(today)}
                  weekStart={weekStart}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      {bookingSlot && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[480px]"
          description={slotTitle(bookingSlot)}
          footer={
            <>
              <Button disabled={bookMutation.isPending} onClick={() => setBookingSlot(null)} variant="secondary">
                Cancel
              </Button>
              <Button disabled={bookMutation.isPending} onClick={() => void confirmBooking()}>
                <CalendarCheck size={16} />
                {bookMutation.isPending ? "Booking..." : "Confirm booking"}
              </Button>
            </>
          }
          onClose={() => setBookingSlot(null)}
          title="Confirm booking"
        >
          <div className="grid gap-4">
            <TextInput
              id="room-booked-for"
              label="Booked for (optional)"
              maxLength={255}
              onChange={(event) => setBookedFor(event.target.value)}
              placeholder="e.g. Group 12 EXE101, Mr. Nam"
              value={bookedFor}
            />
            <label className="grid gap-[7px]" htmlFor="room-booking-note">
              <span className="text-[13px] font-medium text-foreground">Note (optional)</span>
              <textarea
                className="min-h-20 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-brand-secondary"
                id="room-booking-note"
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                value={note}
              />
            </label>
          </div>
        </ResponsiveDialog>
      )}

      {viewingSlot && !releasing && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[480px]"
          description={slotTitle(viewingSlot)}
          footer={
            <>
              <Button onClick={() => setViewingSlot(null)} variant="secondary">
                Close
              </Button>
              <Button onClick={() => setReleasing(true)} variant="danger">
                Release booking
              </Button>
            </>
          }
          onClose={() => setViewingSlot(null)}
          title="Booked slot"
        >
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-muted">Booked for</dt>
              <dd className="font-medium text-foreground">{viewingSlot.bookedFor || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Note</dt>
              <dd className="whitespace-pre-wrap text-foreground">{viewingSlot.note || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Confirmed by</dt>
              <dd className="text-foreground">
                {viewingSlot.bookedByEmail ?? "—"}
                {viewingSlot.bookedAt ? ` · ${formatDateTime(viewingSlot.bookedAt)}` : ""}
              </dd>
            </div>
          </dl>
        </ResponsiveDialog>
      )}

      {viewingSlot && releasing && (
        <ActionConfirmDialog
          confirmLabel="Release booking"
          description={`${slotTitle(viewingSlot)} will become available again.`}
          onClose={() => setReleasing(false)}
          onConfirm={confirmRelease}
          pendingLabel="Releasing..."
          title="Release this booking?"
        />
      )}
    </div>
  );
}
