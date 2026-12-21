"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Clock3,
  ExternalLink,
  ImageIcon,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  type MentorAvailabilitySlotDto,
  type MentorMeetingDto,
  MeetingConfirmationStatus,
  formatMentorIdentity,
  getMeetingDisplayStatus,
  useBookMeeting,
  useDeleteMeetingEvidence,
  useGroupMeetings,
  useMentorAvailabilityForGroup,
  useSubmitMeetingEvidence,
} from "@/modules/mentoring";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  LoadingState,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError } from "@/shared/lib";
import type { GroupDetailDto } from "../../types";
import {
  formatGroupMentorContacts,
  getGroupMentors,
  getGroupMeetingLimit,
  MEETINGS_PER_MENTOR,
} from "../../utils/group-mentors";
import {
  BOOKING_LEAD_TIME_MESSAGE,
  canBookMentorSlot,
} from "./meeting-booking.utils";

type MeetingBookingSectionProps = {
  canBook: boolean;
  group: GroupDetailDto;
  sessionEmail?: string;
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(
    new Date(value),
  );
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(
    new Date(value),
  );
}

function getBookingErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "Unable to book this availability slot.";
  }
  if (/slot.*(not available|past|booked)/i.test(error.message)) {
    return "This slot is no longer available. The schedule has been refreshed.";
  }
  return error.message;
}

export function MeetingBookingSection({
  canBook,
  group,
  sessionEmail,
}: MeetingBookingSectionProps) {
  const meetingsQuery = useGroupMeetings(group.id);
  const assignedMentors = getGroupMentors(group);
  const mentorContacts = formatGroupMentorContacts(group);
  const availabilityQuery = useMentorAvailabilityForGroup(
    assignedMentors.length > 0 ? group.id : null,
  );
  const bookingMutation = useBookMeeting();
  const evidenceMutation = useSubmitMeetingEvidence();
  const deleteEvidenceMutation = useDeleteMeetingEvidence();
  const [bookingSlot, setBookingSlot] =
    useState<MentorAvailabilitySlotDto | null>(null);
  const [evidenceUrls, setEvidenceUrls] = useState<Record<number, string>>({});
  const [evidenceToDelete, setEvidenceToDelete] =
    useState<MentorMeetingDto | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const meetings = useMemo(
    () => meetingsQuery.data?.data ?? [],
    [meetingsQuery.data?.data],
  );
  const availableSlots = useMemo(
    () =>
      (availabilityQuery.data?.data ?? []).filter(
        (slot) =>
          slot.status === "AVAILABLE" && new Date(slot.startAt).getTime() > now,
      ),
    [availabilityQuery.data?.data, now],
  );
  const activeMeetings = meetings.filter(
    (meeting) => meeting.status !== "CANCELED",
  );
  const activeMeetingCount = activeMeetings.length;
  const meetingLimit = getGroupMeetingLimit(group);
  const meetingLimitReached = activeMeetingCount >= meetingLimit;
  const activeMeetingCountsByMentor = activeMeetings.reduce(
    (counts, meeting) => {
      counts.set(meeting.mentorId, (counts.get(meeting.mentorId) ?? 0) + 1);
      return counts;
    },
    new Map<number, number>(),
  );
  const currentStudent = (group.members ?? []).find(
    (member) =>
      member.email.toLowerCase() === sessionEmail?.toLowerCase(),
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  async function submitEvidence(meetingId: number) {
    const imageUrl = evidenceUrls[meetingId]?.trim();
    if (!imageUrl) return;

    try {
      const response = await evidenceMutation.mutateAsync({
        groupId: group.id,
        imageUrl,
        meetingId,
      });
      toast.success(
        response.data.status === "COMPLETED"
          ? "Evidence submitted. The meeting is now complete."
          : "Evidence submitted. Awaiting mentor confirmation.",
      );
      setEvidenceUrls((value) => ({ ...value, [meetingId]: "" }));
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to submit evidence.",
      );
    }
  }

  async function deleteEvidence() {
    if (!evidenceToDelete) return;
    try {
      await deleteEvidenceMutation.mutateAsync({
        groupId: group.id,
        meetingId: evidenceToDelete.id,
      });
      toast.success("Evidence removed. You can now submit a replacement.");
      setEvidenceToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to remove meeting evidence.",
      );
    }
  }

  async function confirmBooking() {
    if (!bookingSlot) return;

    const currentTime = Date.now();
    if (!canBookMentorSlot(bookingSlot.startAt, currentTime)) {
      setNow(currentTime);
      toast.error(BOOKING_LEAD_TIME_MESSAGE);
      return;
    }

    try {
      await bookingMutation.mutateAsync({
        groupId: group.id,
        slotId: bookingSlot.id,
      });
      setBookingSlot(null);
      toast.success("Mentor meeting booked successfully.");
    } catch (error) {
      await Promise.allSettled([
        availabilityQuery.refetch(),
        meetingsQuery.refetch(),
      ]);
      setBookingSlot(null);
      toast.error(getBookingErrorMessage(error));
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          description={
            assignedMentors.length > 0
              ? `Assigned mentors: ${mentorContacts}`
              : "A mentor must be assigned before meetings can be booked."
          }
          title="Mentor meetings"
        />
        <CardContent className="grid min-w-0 gap-6">
          {assignedMentors.length === 0 ? (
            <EmptyState
              icon={<CalendarClock size={22} />}
              title="No mentor assigned"
            />
          ) : (
            <>
              <section className="grid min-w-0 gap-3">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="grid min-w-0 gap-1">
                    <h3 className="m-0 text-base font-bold text-foreground">
                      Upcoming availability
                    </h3>
                    <p className="m-0 text-sm text-muted">
                      Choose a published time from either assigned mentor.
                    </p>
                  </div>
                  <Badge tone={meetingLimitReached ? "warning" : "neutral"}>
                    {activeMeetingCount}/{meetingLimit} meetings
                  </Badge>
                </div>

                {group.studentReadOnly ? (
                  <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted">
                    This term has ended. Availability is read-only.
                  </div>
                ) : !canBook ? (
                  <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted">
                    Only the group leader can book an availability slot.
                  </div>
                ) : meetingLimitReached ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    This group already has the maximum of {meetingLimit}{" "}
                    non-canceled mentor meetings.
                  </div>
                ) : null}

                {availabilityQuery.isLoading ? (
                  <LoadingState title="Loading mentor availability" />
                ) : availabilityQuery.isError ? (
                  <EmptyState
                    description="Refresh the page or try again later."
                    title="Unable to load availability"
                  />
                ) : availableSlots.length === 0 ? (
                  <EmptyState
                    description="Your mentors have not published any future slots."
                    title="No available slots"
                  />
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {availableSlots.map((slot) => {
                      const bookingWindowOpen = canBookMentorSlot(
                        slot.startAt,
                        now,
                      );
                      const mentorMeetingLimitReached =
                        (activeMeetingCountsByMentor.get(slot.mentorId) ?? 0) >=
                        MEETINGS_PER_MENTOR;
                      const slotQuotaReached =
                        meetingLimitReached || mentorMeetingLimitReached;

                      return (
                        <article
                          className="grid min-w-0 gap-3 rounded-xl border border-border bg-background p-4"
                          key={slot.id}
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-primary">
                              <Clock3 size={18} />
                            </span>
                            <div className="grid min-w-0 gap-1">
                              <strong className="break-words text-sm text-foreground">
                                {formatDate(slot.startAt)}
                              </strong>
                              <span className="text-sm text-muted">
                                {formatTime(slot.startAt)}–
                                {formatTime(slot.endAt)}
                              </span>
                              <span className="break-words text-xs text-muted">
                                Mentor: {formatMentorIdentity(slot)}
                              </span>
                            </div>
                          </div>
                          {slot.note && (
                            <p className="m-0 break-words text-sm text-muted">
                              {slot.note}
                            </p>
                          )}
                          {canBook && (
                            <div className="grid gap-2">
                              <Button
                                disabled={
                                  bookingMutation.isPending ||
                                  !bookingWindowOpen ||
                                  slotQuotaReached
                                }
                                onClick={() => setBookingSlot(slot)}
                                size="sm"
                              >
                                {meetingLimitReached
                                  ? "Group limit reached"
                                  : mentorMeetingLimitReached
                                    ? "Mentor limit reached"
                                    : bookingWindowOpen
                                      ? "Book this slot"
                                      : "Booking closed"}
                              </Button>
                              {!slotQuotaReached && !bookingWindowOpen && (
                                <p className="m-0 text-xs leading-5 text-amber-700">
                                  {BOOKING_LEAD_TIME_MESSAGE}
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="grid min-w-0 gap-3 border-t border-border pt-5">
                <h3 className="m-0 text-base font-bold text-foreground">
                  Meeting history
                </h3>
                {meetingsQuery.isLoading ? (
                  <LoadingState title="Loading meeting reports" />
                ) : meetingsQuery.isError ? (
                  <EmptyState title="Unable to load meeting reports" />
                ) : meetings.length === 0 ? (
                  <EmptyState
                    description="Booked meetings and external meetings recorded by the mentor will appear here."
                    title="No meetings yet"
                  />
                ) : (
                  <div className="grid gap-4">
                    {meetings.map((meeting) => {
                      const canSubmit =
                        meeting.status === "SCHEDULED" &&
                        new Date(meeting.endAt).getTime() <= now;
                      const displayStatus = getMeetingDisplayStatus(meeting, now);
                      const canDeleteEvidence = Boolean(
                        !group.studentReadOnly &&
                          (meeting.status === "SCHEDULED" ||
                            meeting.status === "COMPLETED") &&
                          meeting.evidenceImageUrl &&
                          currentStudent &&
                          (meeting.evidenceSubmittedByStudentId === currentStudent.studentId ||
                            group.leader?.id === currentStudent.studentId),
                      );

                      return (
                        <article
                          className="grid gap-3 rounded-xl border border-border bg-background p-4"
                          key={meeting.id}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <strong className="text-foreground">
                                {formatDateTime(meeting.startAt)}–
                                {formatDateTime(meeting.endAt)}
                              </strong>
                              <p className="m-0 mt-1 break-words text-sm text-muted">
                                Mentor: {formatMentorIdentity(meeting)}
                              </p>
                              <p className="m-0 mt-1 text-sm text-muted">
                                {meeting.note || "No note"}
                              </p>
                            </div>
                            <Badge
                              tone={
                                meeting.status === "COMPLETED"
                                  ? "success"
                                  : meeting.status === "CANCELED"
                                    ? "danger"
                                    : "warning"
                              }
                            >
                              {displayStatus}
                            </Badge>
                          </div>
                          <MeetingConfirmationStatus meeting={meeting} />
                          {meeting.meetLink && (
                            <a
                              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-primary"
                              href={meeting.meetLink}
                              rel="noreferrer"
                              target="_blank"
                            >
                              <ExternalLink size={14} /> Open meeting link
                            </a>
                          )}
                          {!meeting.meetLink && meeting.status === "SCHEDULED" && (
                            <p className="m-0 text-sm text-muted">
                              The Google Meet link is being created. Check back in a minute.
                            </p>
                          )}
                          {meeting.evidenceImageUrl ? (
                            <div className="grid gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
                              <span>
                                Evidence submitted by{" "}
                                {meeting.evidenceSubmittedByStudentName ??
                                  "a group member"}
                                .
                              </span>
                              <a
                                className="inline-flex items-center gap-1 font-semibold"
                                href={meeting.evidenceImageUrl}
                                rel="noreferrer"
                                target="_blank"
                              >
                                <ImageIcon size={14} /> View evidence image
                              </a>
                              {canDeleteEvidence && (
                                <Button
                                  className="w-fit"
                                  disabled={deleteEvidenceMutation.isPending}
                                  icon={<Trash2 size={14} />}
                                  onClick={() => setEvidenceToDelete(meeting)}
                                  size="sm"
                                  variant="danger"
                                >
                                  Delete evidence
                                </Button>
                              )}
                            </div>
                          ) : canSubmit ? (
                            <div className="grid gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                              <TextInput
                                label="Evidence image URL"
                                onChange={(event) =>
                                  setEvidenceUrls((value) => ({
                                    ...value,
                                    [meeting.id]: event.target.value,
                                  }))
                                }
                                placeholder="https://..."
                                type="url"
                                value={evidenceUrls[meeting.id] ?? ""}
                              />
                              <Button
                                className="w-fit"
                                disabled={
                                  !evidenceUrls[meeting.id]?.trim() ||
                                  evidenceMutation.isPending
                                }
                                onClick={() => submitEvidence(meeting.id)}
                                size="sm"
                              >
                                Submit evidence
                              </Button>
                            </div>
                          ) : meeting.status === "SCHEDULED" ? (
                            <p className="m-0 text-xs text-muted">
                              Evidence can be submitted by any active member
                              after the meeting ends.
                            </p>
                          ) : null}
                          {meeting.cancelReason && (
                            <p className="m-0 text-sm text-red-700">
                              Reason: {meeting.cancelReason}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </CardContent>
      </Card>

      {bookingSlot && (
        <ResponsiveDialog
          description={`${formatDate(bookingSlot.startAt)}, ${formatTime(
            bookingSlot.startAt,
          )}–${formatTime(bookingSlot.endAt)}`}
          footer={
            <>
              <Button
                disabled={bookingMutation.isPending}
                onClick={() => setBookingSlot(null)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={
                  bookingMutation.isPending ||
                  !canBookMentorSlot(bookingSlot.startAt, now)
                }
                onClick={confirmBooking}
              >
                {bookingMutation.isPending ? "Booking..." : "Confirm booking"}
              </Button>
            </>
          }
          onClose={() => setBookingSlot(null)}
          title="Book this mentor slot?"
        >
          <p className="m-0 text-sm leading-6 text-muted">
            This availability slot will be reserved for {group.name} and will
            count toward this mentor&apos;s {MEETINGS_PER_MENTOR}-meeting limit
            and the group&apos;s {meetingLimit}-meeting limit.
          </p>
          <p className="m-0 mt-3 break-words text-sm leading-6 text-muted">
            Mentor:{" "}
            <strong className="font-medium text-foreground">
              {formatMentorIdentity(bookingSlot)}
            </strong>
          </p>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 shrink-0"
              size={18}
            />
            <p className="m-0">
              After confirming this booking, students cannot cancel or
              reschedule it themselves. Please contact the mentor if you need
              help changing the meeting time.
            </p>
          </div>
          {!canBookMentorSlot(bookingSlot.startAt, now) && (
            <p className="m-0 mt-3 text-sm leading-6 text-amber-700">
              {BOOKING_LEAD_TIME_MESSAGE}
            </p>
          )}
        </ResponsiveDialog>
      )}

      {evidenceToDelete && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[520px]"
          description={
            evidenceToDelete.status === "COMPLETED"
              ? "The evidence link will be removed and this meeting will return to awaiting evidence. The mentor confirmation will be kept."
              : "The current evidence link will be removed. An active group member can submit a replacement afterward."
          }
          footer={(
            <>
              <Button
                disabled={deleteEvidenceMutation.isPending}
                onClick={() => setEvidenceToDelete(null)}
                variant="secondary"
              >
                Keep evidence
              </Button>
              <Button
                disabled={deleteEvidenceMutation.isPending}
                onClick={() => void deleteEvidence()}
                variant="danger"
              >
                {deleteEvidenceMutation.isPending ? "Deleting..." : "Delete evidence"}
              </Button>
            </>
          )}
          onClose={() => setEvidenceToDelete(null)}
          title="Delete submitted evidence?"
        >
          <p className="m-0 text-sm leading-6 text-muted">
            This action does not cancel the meeting or reset the mentor
            confirmation. After replacement evidence is submitted, a
            mentor-confirmed meeting will become completed again automatically.
          </p>
        </ResponsiveDialog>
      )}
    </>
  );
}
