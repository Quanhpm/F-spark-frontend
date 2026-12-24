import type { MeetingAttendanceStatus } from "@/modules/mentoring";

import type { GroupGradeMatrixDto, MemberRow, UpsertMilestoneAttendanceRequest } from "../types";

export type AttendanceDraft = { status: MeetingAttendanceStatus | null; note: string };

/** Only the members the instructor touched, by student id. */
export type AttendanceDrafts = Record<number, AttendanceDraft>;

export function savedAttendance(member: MemberRow, milestoneId: number) {
  return member.milestoneScores.find((item) => item.milestoneId === milestoneId)?.checkpointAttendance ?? null;
}

export function attendanceEntry(member: MemberRow, milestoneId: number, drafts: AttendanceDrafts): AttendanceDraft {
  const saved = savedAttendance(member, milestoneId);
  return drafts[member.studentId] ?? { note: saved?.note ?? "", status: saved?.status ?? null };
}

/** What differs from the saved attendance, ready to send. Being present needs no note. */
export function unsavedAttendance(
  matrix: GroupGradeMatrixDto | undefined,
  milestoneId: number,
  drafts: AttendanceDrafts,
): UpsertMilestoneAttendanceRequest["attendances"] {
  return (matrix?.members ?? []).flatMap((member) => {
    const draft = drafts[member.studentId];
    if (!draft?.status) return [];
    const saved = savedAttendance(member, milestoneId);
    const note = draft.status === "PRESENT" ? null : draft.note.trim() || null;
    if (saved && saved.status === draft.status && (saved.note ?? null) === note) return [];
    return [{ note, status: draft.status, studentId: member.studentId }];
  });
}
