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

import { useBookRoomDay, useBookRoomSlot, useReleaseRoomSlot, useRooms, useRoomWeek } from "../hooks";
import type { RoomSlotDto } from "../types";
import { formatDateTime, mondayOf, shortTime, toIsoDate } from "../utils/week";
import { RoomWeekGrid } from "./room-week-grid";
import { RoomWeekToolbar } from "./room-week-toolbar";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

function dateLabel(iso: string) {
  return iso.split("-").reverse().join("/");
}

function timeRange(slot: RoomSlotDto) {
  return `${shortTime(slot.startTime)}–${shortTime(slot.endTime)}`;
}

export function slotTitle(slot: RoomSlotDto) {
  return `Room ${slot.roomNumber} · ${dateLabel(slot.slotDate)} · ${timeRange(slot)}`;
}

/** The slots of a day that can still be booked, earliest first. */
function freeSlotsOf(slots: RoomSlotDto[], dayIso: string) {
  return slots
    .filter((slot) => slot.slotDate === dayIso && slot.status === "AVAILABLE" && !slot.past)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** One slot, or every free slot of one day. */
type BookingTarget = { kind: "slot"; slot: RoomSlotDto } | { dayIso: string; kind: "day"; slots: RoomSlotDto[] };

/** Staff see which slots are available or booked, confirm a booking, or release one. */
export function StaffRoomsPage() {
  const today = new Date();
  const currentWeekStart = mondayOf(today);
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [pickedRoomId, setRoomId] = useState<number | null>(null);
  const [booking, setBooking] = useState<BookingTarget | null>(null);
  const [viewingSlot, setViewingSlot] = useState<RoomSlotDto | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [bookedFor, setBookedFor] = useState("");
  const [bookedForMissing, setBookedForMissing] = useState(false);
  const [note, setNote] = useState("");

  const roomsQuery = useRooms("staff");
  const rooms = roomsQuery.data?.data ?? [];
  // The picked room, or the first one until staff pick another.
  const roomId = rooms.some((room) => room.id === pickedRoomId) ? pickedRoomId : (rooms[0]?.id ?? null);
  const weekQuery = useRoomWeek("staff", roomId, weekStart);
  const slots = weekQuery.data?.data.slots ?? [];
  const bookMutation = useBookRoomSlot();
  const bookDayMutation = useBookRoomDay();
  const releaseMutation = useReleaseRoomSlot();
  const bookingPending = bookMutation.isPending || bookDayMutation.isPending;
  const roomNumber = rooms.find((room) => room.id === roomId)?.roomNumber ?? "";

  function startBooking(target: BookingTarget) {
    setBookedFor("");
    setBookedForMissing(false);
    setNote("");
    setBooking(target);
  }

  function openSlot(slot: RoomSlotDto) {
    if (slot.status === "BOOKED") {
      setViewingSlot(slot);
      return;
    }
    startBooking({ kind: "slot", slot });
  }

  async function confirmBooking() {
    if (!booking) return;
    if (!bookedFor.trim()) {
      setBookedForMissing(true);
      return;
    }
    const details = { bookedFor: bookedFor.trim(), note: note.trim() || undefined };
    try {
      if (booking.kind === "slot") {
        await bookMutation.mutateAsync({ payload: details, slotId: booking.slot.id });
        toast.success(`${slotTitle(booking.slot)} is booked.`);
      } else if (roomId !== null) {
        const result = await bookDayMutation.mutateAsync({ ...details, date: booking.dayIso, roomId });
        const count = result.data.length;
        toast.success(`Room ${roomNumber} · ${dateLabel(booking.dayIso)}: ${count} ${count === 1 ? "slot" : "slots"} booked.`);
      }
      setBooking(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.error(
          booking.kind === "slot"
            ? "This slot has just been booked by someone else."
            : "No free slots are left on this day. The timetable has been refreshed.",
        );
        setBooking(null);
        return;
      }
      toast.error(errorMessage(error, booking.kind === "slot" ? "Unable to book this slot." : "Unable to book this day."));
    }
  }

  function bookDayButton(dayIso: string) {
    const free = freeSlotsOf(slots, dayIso);
    if (free.length === 0) return null;
    return (
      <button
        aria-label={`Book all free slots on ${dateLabel(dayIso)}`}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 transition-colors hover:border-emerald-500 hover:bg-emerald-100"
        onClick={() => startBooking({ dayIso, kind: "day", slots: free })}
        title="Book every free slot of this day"
        type="button"
      >
        <CalendarCheck aria-hidden size={12} />
        {/* Buttons inherit the page font (globals.css), so the size goes on the text. */}
        <span className="text-[11px] font-semibold">Book day</span>
      </button>
    );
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
              {weekQuery.isLoading ? (
                <LoadingState title="Loading slots" />
              ) : weekQuery.isError ? (
                <EmptyState description={errorMessage(weekQuery.error, "Unable to load the slots.")} title="Unable to load" />
              ) : (
                <RoomWeekGrid
                  dayAction={bookDayButton}
                  isSlotEnabled={(slot) => slot.status === "BOOKED" || !slot.past}
                  onSlotClick={openSlot}
                  slots={slots}
                  todayIso={toIsoDate(today)}
                  weekStart={weekStart}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      {booking && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[480px]"
          description={
            booking.kind === "slot"
              ? slotTitle(booking.slot)
              : `Room ${roomNumber} · ${dateLabel(booking.dayIso)} · every free slot of the day`
          }
          footer={
            <>
              <Button disabled={bookingPending} onClick={() => setBooking(null)} variant="secondary">
                Cancel
              </Button>
              <Button disabled={bookingPending} onClick={() => void confirmBooking()}>
                <CalendarCheck size={16} />
                {bookingPending
                  ? "Booking..."
                  : booking.kind === "slot"
                    ? "Confirm booking"
                    : `Book ${booking.slots.length} ${booking.slots.length === 1 ? "slot" : "slots"}`}
              </Button>
            </>
          }
          onClose={() => setBooking(null)}
          title={booking.kind === "slot" ? "Confirm booking" : "Book whole day"}
        >
          <div className="grid gap-4">
            {booking.kind === "day" && (
              <div className="grid gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
                <span>
                  {booking.slots.length} free {booking.slots.length === 1 ? "slot" : "slots"} will be booked. Slots
                  already booked stay as they are.
                </span>
                <ul aria-label="Slots to book" className="flex flex-wrap gap-1.5">
                  {booking.slots.map((slot) => (
                    <li className="rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-emerald-700" key={slot.id}>
                      {timeRange(slot)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <TextInput
              id="room-booked-for"
              error={bookedForMissing ? "Enter who the room is booked for." : undefined}
              label="Booked for"
              maxLength={255}
              onChange={(event) => {
                setBookedFor(event.target.value);
                if (event.target.value.trim()) setBookedForMissing(false);
              }}
              required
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
