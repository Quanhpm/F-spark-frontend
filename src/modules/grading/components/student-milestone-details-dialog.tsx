"use client";

import {
  Badge,
  LoadingState,
  ResponsiveDialog,
} from "@/shared/components";
import { ATTENDANCE_LABELS, ATTENDANCE_TONES } from "@/modules/mentoring";
import type { CourseMilestoneDto } from "@/modules/milestones";

import type { MemberRow, MilestoneColumn } from "../types";
import { savedAttendance } from "./checkpoint-attendance";
import { ContributionEditor } from "./contribution-editor";

type StudentMilestoneDetailsDialogProps = {
  canEditContributions: boolean;
  courseCode: string;
  currentStudentId?: number | null;
  groupId: number;
  isMilestoneDetailsError: boolean;
  isMilestoneDetailsLoading: boolean;
  leaderStudentId?: number | null;
  members: MemberRow[];
  milestone: MilestoneColumn;
  milestoneDetails?: CourseMilestoneDto | null;
  onClose: () => void;
  term: string;
  studentReadOnly?: boolean;
};

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DetailItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 rounded-xl border border-border bg-background p-3">
      <span className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
        {label}
      </span>
      <span className="min-w-0 break-words text-sm font-semibold text-foreground">
        {value}
      </span>
    </div>
  );
}

export function StudentMilestoneDetailsDialog({
  canEditContributions,
  courseCode,
  currentStudentId,
  groupId,
  isMilestoneDetailsError,
  isMilestoneDetailsLoading,
  leaderStudentId,
  members,
  milestone,
  milestoneDetails,
  onClose,
  term,
  studentReadOnly = false,
}: StudentMilestoneDetailsDialogProps) {
  const currentStudent = members.find(
    (member) => member.studentId === currentStudentId,
  );
  const currentStudentScore = currentStudent?.milestoneScores.find(
    (score) => score.milestoneId === milestone.milestoneId,
  );
  const attendance = members.map((member) => ({
    member,
    status: savedAttendance(member, milestone.milestoneId)?.status ?? null,
  }));
  const readOnlyReason = studentReadOnly
    ? `Term ${term} has ended — contributions are read-only.`
    : milestone.graded
      ? "Contributions are locked after this milestone has been graded."
      : "Only the group leader can update contribution percentages.";

  return (
    <ResponsiveDialog
      bodyClassName="min-[900px]:overflow-hidden"
      className="min-[761px]:max-w-[1120px]"
      closeLabel="Close milestone details"
      description={`${term} · ${courseCode}`}
      mobileMode="fullscreen"
      onClose={onClose}
      title={milestone.title}
    >
      <div className="grid min-w-0 gap-5 min-[900px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] min-[900px]:items-start">
        <section className="grid min-w-0 gap-5 min-[900px]:max-h-[calc(100dvh-11rem)] min-[900px]:overflow-y-auto min-[900px]:pr-1">
          <div className="flex flex-wrap gap-2">
            <Badge tone={milestone.graded ? "success" : "neutral"}>
              {milestone.graded ? "Graded" : "Not graded"}
            </Badge>
            <Badge tone={milestone.gradeComplete ? "success" : "warning"}>
              {milestone.gradeComplete ? "Grading complete" : "In progress"}
            </Badge>
            {milestoneDetails?.status && (
              <Badge tone="neutral">{milestoneDetails.status}</Badge>
            )}
          </div>

          {isMilestoneDetailsLoading && !milestoneDetails ? (
            <LoadingState title="Loading milestone details" />
          ) : (
            <>
              {isMilestoneDetailsError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Additional milestone details are unavailable. Your contribution
                  is still shown below.
                </div>
              )}

              <div className="grid gap-2">
                <h3 className="m-0 text-sm font-bold text-foreground">
                  Milestone information
                </h3>
                <p className="m-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                  {milestoneDetails?.description || "No description provided."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-[480px]:grid-cols-1">
                <DetailItem label="Term" value={milestoneDetails?.term ?? term} />
                <DetailItem
                  label="Course"
                  value={milestoneDetails?.courseCode ?? courseCode}
                />
                <DetailItem
                  label="Weight"
                  value={`${milestoneDetails?.weight ?? milestone.weight}%`}
                />
                <DetailItem
                  label="Max score"
                  value={milestoneDetails?.maxScore ?? milestone.maxScore}
                />
                <DetailItem
                  label="Deadline"
                  value={formatDateTime(milestoneDetails?.deadlineAt)}
                />
                <DetailItem
                  label="Position"
                  value={milestoneDetails?.position ?? "Not available"}
                />
                <DetailItem
                  label="Instructor"
                  value={milestoneDetails?.instructorName ?? "Not available"}
                />
                <DetailItem
                  label="Status"
                  value={milestoneDetails?.status ?? "Not available"}
                />
              </div>
            </>
          )}

          <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4">
            <h3 className="m-0 text-sm font-bold text-foreground">
              Contribution and grading
            </h3>
            <DetailItem
              label="My contribution"
              value={
                typeof currentStudentScore?.contributionPercent === "number" &&
                Number.isFinite(currentStudentScore.contributionPercent)
                  ? `${currentStudentScore.contributionPercent}%`
                  : "Not available"
              }
            />
            {!milestone.graded && milestone.lastReopen && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Your instructor reopened the contributions on{" "}
                {formatDateTime(milestone.lastReopen.reopenedAt)}: {milestone.lastReopen.reason}. Review the split
                and agree again.
              </div>
            )}
            <p className="m-0 text-sm text-muted">
              {milestone.graded
                ? "Your instructor has graded this milestone. Scores and feedback are only visible to your group's instructor."
                : "This milestone has not been graded yet."}
            </p>
          </div>

          <section
            aria-label="Checkpoint attendance"
            className="grid gap-2 rounded-2xl border border-border bg-surface p-4"
          >
            <h3 className="m-0 text-sm font-bold text-foreground">Checkpoint attendance</h3>
            {attendance.some(({ status }) => status) ? (
              <ul className="m-0 list-none divide-y divide-border/60 p-0">
                {attendance.map(({ member, status }) => (
                  <li className="flex items-center justify-between gap-3 py-2 text-sm" key={member.studentId}>
                    <span className="min-w-0 break-words font-semibold text-foreground">
                      {member.studentName}
                      {member.studentId === currentStudentId && <span className="font-normal text-muted"> (you)</span>}
                    </span>
                    <Badge className="shrink-0" size="sm" tone={status ? ATTENDANCE_TONES[status] : "neutral"}>
                      {status ? ATTENDANCE_LABELS[status] : "Not marked"}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-muted">Your instructor has not taken attendance yet.</p>
            )}
          </section>
        </section>

        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 min-[900px]:max-h-[calc(100dvh-11rem)] min-[900px]:overflow-y-auto min-[761px]:p-5">
          <ContributionEditor
            canEdit={canEditContributions}
            currentStudentId={currentStudentId}
            groupId={groupId}
            leaderStudentId={leaderStudentId}
            members={members}
            milestoneId={milestone.milestoneId}
            milestoneTitle={milestone.title}
            readOnlyReason={readOnlyReason}
            agreementStatus={milestone.contributionAgreementStatus}
            contributionRevision={milestone.contributionRevision}
            approvedCount={milestone.approvedCount}
            requiredCount={milestone.requiredCount}
            isGraded={milestone.graded}
            readOnly={studentReadOnly}
          />
        </section>
      </div>
    </ResponsiveDialog>
  );
}
