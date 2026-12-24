import { CheckCheck } from "lucide-react";
import { toast } from "sonner";

import {
  ATTENDANCE_LABELS,
  ATTENDANCE_TONES,
  AttendanceStatusPicker,
  type MeetingAttendanceStatus,
} from "@/modules/mentoring";
import { Badge, Button, TextInput } from "@/shared/components";

import { useSaveCheckpointAttendance } from "../hooks";
import type { GroupGradeMatrixDto } from "../types";
import { attendanceEntry, savedAttendance, unsavedAttendance, type AttendanceDrafts } from "./checkpoint-attendance";

const summaryOrder: MeetingAttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED"];

type CheckpointAttendanceSectionProps = {
  drafts: AttendanceDrafts;
  groupId: number;
  matrix: GroupGradeMatrixDto;
  milestoneId: number;
  onDraftsChange: (drafts: AttendanceDrafts) => void;
  readOnly: boolean;
};

/** Who took part when the checkpoint was graded. Saved on its own, with or without a grade. */
export function CheckpointAttendanceSection({
  drafts,
  groupId,
  matrix,
  milestoneId,
  onDraftsChange,
  readOnly,
}: CheckpointAttendanceSectionProps) {
  const saveMutation = useSaveCheckpointAttendance(milestoneId, groupId);
  const entries = matrix.members.map((member) => ({ entry: attendanceEntry(member, milestoneId, drafts), member }));
  const unsaved = unsavedAttendance(matrix, milestoneId, drafts);
  const summary = summaryOrder.flatMap((status) => {
    const count = entries.filter(({ entry }) => entry.status === status).length;
    return count ? [`${count} ${ATTENDANCE_LABELS[status].toLowerCase()}`] : [];
  });
  const notMarked = entries.filter(({ entry }) => !entry.status).length;
  if (notMarked) summary.push(`${notMarked} not marked`);
  const lastSaved = matrix.members
    .flatMap((member) => savedAttendance(member, milestoneId) ?? [])
    .reduce<{ markedAt: string; markedBy: string | null } | null>(
      (latest, item) => (!latest || new Date(item.markedAt) > new Date(latest.markedAt) ? item : latest),
      null,
    );

  const markAllPresent = () =>
    onDraftsChange(Object.fromEntries(entries.map(({ member }) => [member.studentId, { note: "", status: "PRESENT" }])));

  const save = () =>
    saveMutation.mutate(
      { attendances: unsaved },
      {
        onError: (error) => toast.error(`Failed to save attendance: ${error.message}`),
        onSuccess: () => {
          onDraftsChange({});
          toast.success("Checkpoint attendance saved.");
        },
      },
    );

  return (
    <section aria-label="Checkpoint attendance" className="grid gap-3 rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="m-0 text-sm font-bold text-foreground">Checkpoint attendance</h4>
        {!readOnly && (
          <Button
            disabled={saveMutation.isPending}
            icon={<CheckCheck size={14} />}
            onClick={markAllPresent}
            size="sm"
            type="button"
            variant="ghost"
          >
            Mark all present
          </Button>
        )}
      </div>
      {!readOnly && (
        <p className="m-0 -mt-2 text-xs text-muted">
          Who took part on grading day. It does not change any score. The group sees it, but not your notes.
        </p>
      )}
      <ul className="m-0 list-none divide-y divide-border/60 p-0">
        {entries.map(({ entry, member }) => (
          <li className="grid gap-2 py-2.5 text-sm" key={member.studentId}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <span className="min-w-0 break-words">
                <span className="font-bold text-foreground">{member.studentName}</span>
                <span className="ml-2 font-mono text-xs text-muted">{member.studentCode}</span>
              </span>
              {readOnly ? (
                <Badge size="sm" tone={entry.status ? ATTENDANCE_TONES[entry.status] : "neutral"}>
                  {entry.status ? ATTENDANCE_LABELS[entry.status] : "Not marked"}
                </Badge>
              ) : (
                <AttendanceStatusPicker
                  disabled={saveMutation.isPending}
                  label={`Attendance for ${member.studentName}`}
                  onChange={(status) => onDraftsChange({ ...drafts, [member.studentId]: { ...entry, status } })}
                  value={entry.status}
                />
              )}
            </div>
            {entry.status && entry.status !== "PRESENT" && !readOnly && (
              <TextInput
                aria-label={`Attendance note for ${member.studentName}`}
                disabled={saveMutation.isPending}
                maxLength={500}
                onChange={(event) =>
                  onDraftsChange({ ...drafts, [member.studentId]: { ...entry, note: event.target.value } })
                }
                placeholder="Optional note (students do not see it)"
                shellClassName="!h-10"
                value={entry.note}
              />
            )}
            {readOnly && entry.note && <span className="break-words text-xs text-muted">Note: {entry.note}</span>}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 text-xs leading-5 text-muted">
          <span className="block font-semibold text-foreground">{summary.join(" · ")}</span>
          {unsaved.length > 0 ? (
            <span className="block">Not saved yet</span>
          ) : (
            lastSaved && (
              <span className="block">
                Saved{" "}
                {new Date(lastSaved.markedAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                {lastSaved.markedBy && ` by ${lastSaved.markedBy}`}
              </span>
            )
          )}
        </div>
        {!readOnly && (
          <Button
            className="ml-auto"
            disabled={saveMutation.isPending || unsaved.length === 0}
            onClick={save}
            size="sm"
            type="button"
          >
            {saveMutation.isPending ? "Saving..." : "Save checkpoint attendance"}
          </Button>
        )}
      </div>
    </section>
  );
}
