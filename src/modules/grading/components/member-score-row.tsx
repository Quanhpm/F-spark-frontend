import { ATTENDANCE_LABELS, ATTENDANCE_TONES } from "@/modules/mentoring";
import { Badge, TextInput } from "@/shared/components";

import type { GradeModerationSetting, MemberMilestoneScore, MemberRow } from "../types";
import { describeMemberScore, formatMatrixScore, moderateGroupScore, parseAdjustment } from "./member-score";

export type AdjustmentDraft = {
  points: string;
  reason: string;
};

type MemberScoreRowProps = {
  attendanceWeight: number;
  draft: AdjustmentDraft;
  /** Adjustments can be changed; otherwise the saved one is only shown. */
  editable: boolean;
  graded: boolean;
  /** The group score in the form; null while it is empty or not allowed. */
  groupScore: number | null;
  maxScore: number;
  member: MemberRow;
  milestoneScore: MemberMilestoneScore | undefined;
  /** Null when the admin does not moderate this milestone. */
  moderation: GradeModerationSetting | null;
  onDraftChange: (draft: AdjustmentDraft) => void;
};

function ScoreLine({ label, value }: { label: string; value: ReturnType<typeof describeMemberScore> }) {
  return (
    <span className="block">
      <span className="text-muted">
        {label}: {value.formula}{" "}
      </span>
      <strong className="text-foreground">{value.score}</strong>
      {value.note && <span className="text-muted"> ({value.note})</span>}
    </span>
  );
}

/** One member in the grading form: share, agreement, resulting score and the instructor's own adjustment. */
export function MemberScoreRow({
  attendanceWeight,
  draft,
  editable,
  graded,
  groupScore,
  maxScore,
  member,
  milestoneScore,
  moderation,
  onDraftChange,
}: MemberScoreRowProps) {
  const percent = milestoneScore?.contributionPercent;
  const hasContribution = typeof percent === "number" && Number.isFinite(percent);
  const decision = milestoneScore?.agreementDecision;
  const attendance = milestoneScore?.checkpointAttendance?.status;
  const adjustment = parseAdjustment(draft.points, maxScore);
  const showScore = hasContribution && groupScore !== null && adjustment !== null;

  return (
    <div className="grid gap-2 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="min-w-0">
          <span className="font-bold text-foreground">{member.studentName}</span>
          <span className="ml-2 font-mono text-xs text-muted">{member.studentCode}</span>
          {attendanceWeight > 0 && (
            <span className="block text-xs text-muted">
              Constructivism ({member.fapClassCode ?? "no FAP class"}):{" "}
              {member.attendanceScore !== null ? `${member.attendanceScore}/10` : "not graded yet"}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {attendance && (
            <span title="Checkpoint attendance">
              <Badge tone={ATTENDANCE_TONES[attendance]} size="sm">
                {ATTENDANCE_LABELS[attendance]}
              </Badge>
            </span>
          )}
          <Badge tone={hasContribution ? "brand" : "neutral"} size="sm">
            {hasContribution ? `${percent}%` : "Not submitted"}
          </Badge>
          <Badge tone={decision === "AGREE" ? "success" : decision === "REQUEST_CHANGES" ? "danger" : "neutral"} size="sm">
            {decision === "AGREE"
              ? "Agreed"
              : decision === "REQUEST_CHANGES"
                ? "Changes requested"
                : graded
                  ? "No objection"
                  : "Pending"}
          </Badge>
        </div>
      </div>

      {(showScore || editable) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0 text-xs leading-5">
            {showScore && (
              <>
                <ScoreLine
                  label={moderation ? "Before moderation" : "Member result"}
                  value={describeMemberScore(groupScore, percent, adjustment, maxScore)}
                />
                {moderation && (
                  <ScoreLine
                    label="After moderation"
                    value={describeMemberScore(
                      moderateGroupScore(groupScore, moderation, maxScore),
                      percent,
                      adjustment,
                      maxScore,
                    )}
                  />
                )}
              </>
            )}
          </div>
          {editable && (
            <label className="ml-auto flex shrink-0 items-center gap-2 text-xs font-medium text-foreground">
              Adjust (+/−)
              <TextInput
                aria-invalid={adjustment === null}
                aria-label={`Adjustment for ${member.studentName}`}
                autoComplete="off"
                className="w-14 text-right"
                maxLength={7}
                onChange={(event) => onDraftChange({ ...draft, points: event.target.value })}
                placeholder="0"
                shellClassName={adjustment === null ? "!h-9 px-2.5 !border-red-500" : "!h-9 px-2.5"}
                value={draft.points}
              />
            </label>
          )}
        </div>
      )}

      {editable && adjustment === null && (
        <span className="text-xs text-red-600">
          Enter a number from −{formatMatrixScore(maxScore)} to {formatMatrixScore(maxScore)}, up to 2 decimals.
        </span>
      )}
      {editable && adjustment !== null && adjustment !== 0 && (
        <TextInput
          aria-label={`Reason for ${member.studentName}`}
          error={draft.reason.trim() ? undefined : "Reason is required"}
          maxLength={500}
          onChange={(event) => onDraftChange({ ...draft, reason: event.target.value })}
          placeholder="Reason (students do not see it)"
          shellClassName="!h-10"
          value={draft.reason}
        />
      )}
      {!editable && Boolean(adjustment) && (
        <span className="min-w-0 break-words text-xs text-muted">
          Adjusted by {draft.points}: {draft.reason}
        </span>
      )}
    </div>
  );
}
