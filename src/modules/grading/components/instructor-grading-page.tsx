"use client";

import { useCallback, useId, useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import {
  ActionConfirmDialog,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  ResponsiveDialog,
  Select,
  TextInput,
} from "@/shared/components";
import { cn } from "@/shared/lib";
import { Download, Edit3, Eye, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { useArchivedGradeTerms, useExportGrades, useGradeGroup, useGroupGradeMatrix, useReopenContributions } from "../hooks";
import { unsavedAttendance, type AttendanceDrafts } from "./checkpoint-attendance";
import { CheckpointAttendanceSection } from "./checkpoint-attendance-section";
import { formatModeration } from "./grade-moderation-card";
import { formatMatrixScore, parseAdjustment } from "./member-score";
import { MemberScoreRow, type AdjustmentDraft } from "./member-score-row";
import type { GroupGradeMatrixDto } from "../types";
import { useInstructorMilestoneDashboard } from "@/modules/dashboards";
import type { DashboardMilestoneStatusDto } from "@/modules/dashboards";
import { useInstructorGroups } from "@/modules/groups";

type GradeModalProps = {
  groupId: number;
  groupName: string;
  milestoneId: number;
  milestoneTitle: string;
  onClose: () => void;
  /** Closed terms: grades can be viewed but not changed. */
  readOnly?: boolean;
};

const emptyDraft: AdjustmentDraft = { points: "", reason: "" };

function savedDrafts(matrix: GroupGradeMatrixDto | undefined, milestoneId: number) {
  const drafts: Record<number, AdjustmentDraft> = {};
  matrix?.members.forEach((member) => {
    const saved = member.milestoneScores.find((item) => item.milestoneId === milestoneId);
    if (saved?.adjustment) {
      drafts[member.studentId] = {
        points: `${saved.adjustment > 0 ? "+" : ""}${saved.adjustment}`,
        reason: saved.adjustmentReason ?? "",
      };
    }
  });
  return drafts;
}

function GradeModal({
  groupId,
  groupName,
  milestoneId,
  milestoneTitle,
  onClose,
  readOnly = false,
}: GradeModalProps) {
  const formId = useId();
  const { data: matrixResponse, isLoading } = useGroupGradeMatrix(groupId);
  const matrix = matrixResponse?.data;

  // Find the milestone column
  const column = matrix?.milestones.find((m) => m.milestoneId === milestoneId);
  const maxScore = column?.maxScore ?? 10;
  const isContributionsComplete = column?.contributionsComplete ?? false;
  const agreementStatus = column?.contributionAgreementStatus ?? "NOT_SUBMITTED";
  const changesRequested = agreementStatus === "CHANGES_REQUESTED";
  // The split must be saved for every member; members who have not responded do not block grading,
  // but an open request for changes does.
  const canGrade =
    !readOnly && isContributionsComplete && agreementStatus !== "NOT_SUBMITTED" && !changesRequested;
  const silentCount = Math.max(0, (column?.requiredCount ?? 0) - (column?.approvedCount ?? 0));
  const gradesWithoutFullAgreement = canGrade && !column?.graded && silentCount > 0;
  const [confirmingGrade, setConfirmingGrade] = useState(false);
  const isModerated = Boolean(matrix?.moderation) && column?.moderated === true;
  
  const [score, setScore] = useState<string>(() =>
    column?.groupGrade ? String(column.groupGrade.score) : "",
  );
  const [feedback, setFeedback] = useState<string>(() => column?.groupGrade?.feedback ?? "");
  const [drafts, setDrafts] = useState(() => savedDrafts(matrix, milestoneId));
  const [attendanceDrafts, setAttendanceDrafts] = useState<AttendanceDrafts>({});

  // Reset the form when the saved grade loads or changes, by content: saving attendance also brings a
  // new matrix, and must not wipe a score that is being typed.
  const savedGradeKey = JSON.stringify([
    column?.groupGrade ? String(column.groupGrade.score) : "",
    column?.groupGrade?.feedback ?? "",
    savedDrafts(matrix, milestoneId),
  ]);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const [savedScore, savedFeedback, savedAdjustments] = JSON.parse(savedGradeKey) as [
      string,
      string,
      Record<number, AdjustmentDraft>,
    ];
    setScore(savedScore);
    setFeedback(savedFeedback);
    setDrafts(savedAdjustments);
  }, [savedGradeKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const gradeMutation = useGradeGroup(milestoneId, groupId);
  const reopenMutation = useReopenContributions(milestoneId, groupId);
  const [reopening, setReopening] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const lastReopen = column?.lastReopen ?? null;

  const handleReopen = () => {
    const reason = reopenReason.trim();
    if (!reason) {
      toast.error("Enter a reason for reopening.");
      return;
    }
    reopenMutation.mutate(reason, {
      onSuccess: () => {
        toast.success("Contributions reopened. The group can change its split and respond again before you regrade.");
        onClose();
      },
      onError: (err) => {
        toast.error(`Failed to reopen contributions: ${err.message}`);
      },
    });
  };
  const parsedScore = score.trim() ? Number(score) : null;
  const scoreError =
    parsedScore === null
      ? "Score is required"
      : !Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > maxScore
        ? `Score must be between 0 and ${maxScore}`
        : undefined;

  // Only what changed is sent; the server keeps the other members' adjustments.
  const saved = savedDrafts(matrix, milestoneId);
  const memberAdjustments = (matrix?.members ?? []).flatMap((member) => {
    const draft = drafts[member.studentId] ?? emptyDraft;
    const before = saved[member.studentId] ?? emptyDraft;
    const adjustment = parseAdjustment(draft.points, maxScore);
    const reason = draft.reason.trim();
    const unchanged =
      adjustment === parseAdjustment(before.points, maxScore) && (adjustment === 0 || reason === before.reason);
    return unchanged ? [] : [{ adjustment, reason, studentId: member.studentId }];
  });
  const adjustmentError = memberAdjustments.some(
    (item) => item.adjustment === null || (item.adjustment !== 0 && !item.reason),
  );

  const submitGrade = async () => {
    if (parsedScore === null || adjustmentError) return;
    try {
      await gradeMutation.mutateAsync({
        score: parsedScore,
        feedback: feedback.trim() || undefined,
        memberAdjustments: memberAdjustments.length
          ? memberAdjustments.map((item) => ({
              adjustment: item.adjustment ?? 0,
              reason: item.adjustment ? item.reason : undefined,
              studentId: item.studentId,
            }))
          : undefined,
      });
      toast.success("Grade submitted successfully.");
      onClose();
    } catch (err) {
      toast.error(`Failed to submit grade: ${err instanceof Error ? err.message : "Unknown error"}`);
      throw err;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Saving the grade closes this form, which would lose the marks.
    if (unsavedAttendance(matrix, milestoneId, attendanceDrafts).length > 0) {
      toast.error("Save the checkpoint attendance first.");
      return;
    }
    if (scoreError || parsedScore === null) {
      toast.error(scoreError ?? "Enter a valid score.");
      return;
    }
    if (gradesWithoutFullAgreement) {
      setConfirmingGrade(true);
      return;
    }
    void submitGrade().catch(() => undefined);
  };

  return (
    <ResponsiveDialog
      bodyClassName="p-4 min-[761px]:p-6"
      className="max-[760px]:pt-[env(safe-area-inset-top)] min-[761px]:max-w-[680px]"
      closeLabel="Close grading form"
      footer={
        <>
          <Button
            disabled={gradeMutation.isPending}
            onClick={onClose}
            type="button"
            variant="secondary"
          >
            {readOnly ? "Close" : "Cancel"}
          </Button>
          {!readOnly && (
            <Button
              disabled={gradeMutation.isPending || !canGrade || Boolean(scoreError) || adjustmentError}
              form={formId}
              type="submit"
            >
              {gradeMutation.isPending ? "Submitting..." : "Save Grade"}
            </Button>
          )}
        </>
      }
      mobileMode="fullscreen"
      onClose={onClose}
      title={readOnly ? "Group Milestone Grade" : "Grade Group Milestone"}
      description={`${groupName} · ${milestoneTitle}`}
    >
        {isLoading ? (
          <div className="grid min-h-60 place-items-center">
            <LoadingState title="Loading grade matrix..." />
          </div>
        ) : (
          <div className="grid gap-6">
          {/* Outside the form, so Enter in a note does not submit the grade. */}
          {matrix && matrix.members.length > 0 && (
            <CheckpointAttendanceSection
              drafts={attendanceDrafts}
              groupId={groupId}
              matrix={matrix}
              milestoneId={milestoneId}
              onDraftsChange={setAttendanceDrafts}
              readOnly={readOnly}
            />
          )}
          <form className="grid gap-6" id={formId} onSubmit={handleSubmit}>
            <div className="grid gap-4 rounded-xl border border-border bg-background p-4">
              <h4 className="m-0 text-sm font-bold text-foreground">Group Members &amp; Contributions</h4>
              {canGrade && (
                <p className="m-0 -mt-2 text-xs text-muted">
                  Use Adjust to add or take points from one member. It is applied last and only instructors and admins see it.
                </p>
              )}
              <div className="divide-y divide-border/60">
                {matrix?.members.map((member) => (
                  <MemberScoreRow
                    attendanceWeight={matrix.attendanceWeight}
                    draft={drafts[member.studentId] ?? emptyDraft}
                    editable={canGrade}
                    graded={column?.graded ?? false}
                    groupScore={scoreError ? null : parsedScore}
                    key={member.studentId}
                    maxScore={maxScore}
                    member={member}
                    milestoneScore={member.milestoneScores.find((item) => item.milestoneId === milestoneId)}
                    moderation={isModerated ? matrix.moderation : null}
                    onDraftChange={(draft) => setDrafts((current) => ({ ...current, [member.studentId]: draft }))}
                  />
                ))}
              </div>
            </div>

            {!readOnly && column && !column.graded && lastReopen && (
              <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
                Reopened {new Date(lastReopen.reopenedAt).toLocaleString()}: {lastReopen.reason}
                {typeof lastReopen.previousScore === "number" && (
                  <span className="block text-xs text-muted">
                    Score before reopening: {formatMatrixScore(lastReopen.previousScore)} / {maxScore}
                  </span>
                )}
              </div>
            )}

            {readOnly && (
              <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
                This term is closed. Grades can be viewed and exported, but not changed.
              </div>
            )}

            {!readOnly && !canGrade && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-800 flex items-start gap-2.5">
                <AlertCircle className="size-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  {changesRequested && isContributionsComplete ? (
                    <>
                      <h5 className="m-0 font-bold text-amber-950">Có thành viên yêu cầu sửa tỷ lệ đóng góp</h5>
                      <p className="mt-1 mb-0 text-xs text-amber-900 leading-normal font-medium">
                        Nhóm trưởng cần lưu bản tỷ lệ mới trước khi chấm.
                      </p>
                    </>
                  ) : (
                    <>
                      <h5 className="m-0 font-bold text-amber-950">Nhóm chưa nộp đủ tỷ lệ đóng góp</h5>
                      <p className="mt-1 mb-0 text-xs text-amber-900 leading-normal font-medium">
                        Nhóm trưởng cần nhập % cho mọi thành viên trước khi chấm.
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            {gradesWithoutFullAgreement && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-800 flex items-start gap-2.5">
                <AlertCircle className="size-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <h5 className="m-0 font-bold text-amber-950">
                    Đã đồng ý {column?.approvedCount ?? 0}/{column?.requiredCount ?? 0}
                  </h5>
                  <p className="mt-1 mb-0 text-xs text-amber-900 leading-normal font-medium">
                    Bạn vẫn chấm được. Những thành viên chưa phản hồi sẽ được ghi nhận là No objection (không phản đối).
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <TextInput
                label={`Score${isModerated ? " before moderation" : ""} (0 - ${maxScore})`}
                error={canGrade ? scoreError : undefined}
                type="number"
                min={0}
                max={maxScore}
                step={0.1}
                required
                value={score}
                onChange={(e) => setScore(e.target.value)}
                disabled={!canGrade}
              />

              {isModerated && matrix?.moderation && (
                <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
                  The admin moderates this milestone ({formatModeration(matrix.moderation)}).{" "}
                  {typeof column?.moderatedGroupScore === "number" ? (
                    <>
                      Saved group score: before {formatMatrixScore(column.groupGrade?.score)} / {maxScore}, after{" "}
                      <strong>
                        {formatMatrixScore(column.moderatedGroupScore)} / {maxScore}
                      </strong>
                      .
                    </>
                  ) : (
                    "It is applied to the score you enter here."
                  )}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                  Feedback / Comments
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Enter comments, suggestions or required updates for this milestone..."
                  className="min-h-[120px] w-full rounded-xl border border-border bg-surface p-3 text-base text-foreground outline-none transition-[border-color,box-shadow] focus:border-brand-secondary focus:shadow-[0_0_0_4px_rgba(237,161,47,0.12)] min-[761px]:text-sm disabled:bg-neutral-50/80 disabled:cursor-not-allowed"
                  disabled={!canGrade}
                />
              </div>

              {!readOnly && column?.graded && (
                <div className="grid gap-3 rounded-xl border border-border bg-background p-4">
                  <div>
                    <h5 className="m-0 text-sm font-bold text-foreground">Reopen contributions</h5>
                    <p className="mt-1 mb-0 text-xs text-muted">
                      Removes this grade so the group can change its contribution split and respond to it again.
                      The current grade is kept in the history.
                    </p>
                  </div>
                  {reopening ? (
                    <>
                      <textarea
                        aria-label="Reason for reopening"
                        className="min-h-[80px] w-full rounded-xl border border-border bg-surface p-3 text-base text-foreground outline-none focus:border-brand-secondary min-[761px]:text-sm"
                        maxLength={500}
                        onChange={(e) => setReopenReason(e.target.value)}
                        placeholder="Why the split needs to change (shown to the group)"
                        value={reopenReason}
                      />
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          disabled={reopenMutation.isPending}
                          onClick={() => setReopening(false)}
                          size="sm"
                          type="button"
                          variant="secondary"
                        >
                          Keep the grade
                        </Button>
                        <Button
                          disabled={reopenMutation.isPending || !reopenReason.trim()}
                          onClick={handleReopen}
                          size="sm"
                          type="button"
                          variant="danger"
                        >
                          {reopenMutation.isPending ? "Reopening..." : "Remove grade and reopen"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button
                      className="justify-self-start"
                      onClick={() => setReopening(true)}
                      size="sm"
                      type="button"
                      variant="secondary"
                    >
                      Reopen contributions
                    </Button>
                  )}
                </div>
              )}
            </div>
          </form>
          </div>
        )}
      {confirmingGrade && (
        <ActionConfirmDialog
          confirmLabel="Grade anyway"
          description={`${column?.approvedCount ?? 0} of ${column?.requiredCount ?? 0} members agreed to the contribution split. The ${silentCount} member${silentCount === 1 ? "" : "s"} who have not responded will be recorded as "No objection", and the group can no longer respond after you grade.`}
          onClose={() => setConfirmingGrade(false)}
          onConfirm={submitGrade}
          pendingLabel="Submitting..."
          title="Grade without full agreement?"
        />
      )}
    </ResponsiveDialog>
  );
}

type InstructorGradingPageProps = {
  initialGroupId?: number | null;
  initialMilestoneId?: number | null;
};

const defaultCourseCodes = ["EXE101", "EXE201", "EXE401"] as const;

function buildCourseOptions(courses: string[]) {
  const values = new Set<string>(defaultCourseCodes);
  courses.forEach((course) => {
    const trimmed = course.trim();
    if (trimmed) values.add(trimmed);
  });

  return Array.from(values);
}

/**
 * Reports whether the matrix table is wider than its box, now and whenever either is resized.
 * Returns the cleanup, for use as a ref callback.
 */
export function watchMatrixOverflow(node: HTMLDivElement | null, onChange: (overflows: boolean) => void) {
  const table = node?.querySelector("table");
  if (!node || !table) return;
  const update = () => onChange(table.offsetWidth > node.clientWidth + 1);
  update();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(update);
  observer.observe(node);
  observer.observe(table);
  return () => observer.disconnect();
}

export function InstructorGradingPage({
  initialGroupId,
  initialMilestoneId,
}: InstructorGradingPageProps = {}) {
  const [term, setTerm] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [matrixOverflows, setMatrixOverflows] = useState(false);
  const matrixRef = useCallback((node: HTMLDivElement | null) => watchMatrixOverflow(node, setMatrixOverflows), []);

  const [activeGradeModal, setActiveGradeModal] = useState<{
    groupId: number;
    groupName: string;
    milestoneId: number;
    milestoneTitle: string;
    readOnly: boolean;
  } | null>(null);

  const instructorGroupsQuery = useInstructorGroups();
  const assignedGroups = useMemo(
    () => instructorGroupsQuery.data?.data ?? [],
    [instructorGroupsQuery.data?.data],
  );
  const termOptions = useMemo(
    () =>
      Array.from(
        new Set(assignedGroups.map((group) => group.term).filter(Boolean)),
      ).sort(),
    [assignedGroups],
  );
  const archivedTermsQuery = useArchivedGradeTerms();
  const archivedTerms = (archivedTermsQuery.data?.data ?? []).filter(
    (item) => !termOptions.includes(item),
  );
  const courseOptions = useMemo(
    () =>
      buildCourseOptions(
        assignedGroups.map((group) => group.courseCode).filter(Boolean),
      ),
    [assignedGroups],
  );

  const { data: dashboardResponse, isLoading } =
    useInstructorMilestoneDashboard({
      courseCode: courseCode.trim() || undefined,
      term: term.trim() || undefined,
    });

  const milestoneStatuses = useMemo(
    () => dashboardResponse?.data ?? [],
    [dashboardResponse?.data]
  );

  const exportMutation = useExportGrades();

  // Group status values by groupId
  const groupedData = useMemo(() => {
    const groupsMap = new Map<
      number,
      {
        groupId: number;
        groupName: string;
        groupNo: string;
        milestones: Record<number, DashboardMilestoneStatusDto>;
      }
    >();

    milestoneStatuses.forEach((status) => {
      if (!groupsMap.has(status.groupId)) {
        groupsMap.set(status.groupId, {
          groupId: status.groupId,
          groupName: status.groupName,
          groupNo: status.groupNo,
          milestones: {},
        });
      }
      groupsMap.get(status.groupId)!.milestones[status.milestoneId] = status;
    });

    return Array.from(groupsMap.values());
  }, [milestoneStatuses]);

  // Extract all unique milestone titles
  const milestonesList = useMemo(() => {
    const list: { milestoneId: number; milestoneTitle: string }[] = [];
    const seen = new Set<number>();
    milestoneStatuses.forEach((status) => {
      if (!seen.has(status.milestoneId)) {
        seen.add(status.milestoneId);
        list.push({
          milestoneId: status.milestoneId,
          milestoneTitle: status.milestoneTitle,
        });
      }
    });
    return list;
  }, [milestoneStatuses]);

  const matrixSummary = useMemo(() => {
    let gradedCount = 0;
    let ungradedCount = 0;

    groupedData.forEach((row) => {
      milestonesList.forEach((milestone) => {
        const status = row.milestones[milestone.milestoneId];
        if (!status) return;

        if (status.graded) {
          gradedCount += 1;
        } else {
          ungradedCount += 1;
        }
      });
    });

    return {
      gradedCount,
      groupCount: groupedData.length,
      milestoneCount: milestonesList.length,
      ungradedCount,
    };
  }, [groupedData, milestonesList]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!initialGroupId || !initialMilestoneId) return;
    const group = groupedData.find((item) => item.groupId === initialGroupId);
    const status = group?.milestones[initialMilestoneId];
    if (!group || !status) return;
    setActiveGradeModal({
      groupId: group.groupId,
      groupName: group.groupName,
      milestoneId: initialMilestoneId,
      milestoneTitle: status.milestoneTitle,
      readOnly: status.termClosed,
    });
  }, [groupedData, initialGroupId, initialMilestoneId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleExportCsv = () => {
    exportMutation.mutate({
      courseCode: courseCode.trim() || undefined,
      term: term.trim() || undefined,
    });
  };

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Grading Matrix"
          description="Evaluate graduation thesis group submissions and review milestones grades."
        />
        <Button
          variant="secondary"
          onClick={handleExportCsv}
          disabled={exportMutation.isPending || groupedData.length === 0}
          size="md"
        >
          <Download className="size-4 mr-1.5" />
          <span>{exportMutation.isPending ? "Exporting..." : "Export Excel"}</span>
        </Button>
      </div>

      <Card>
        <CardHeader
          title="Filter and Export"
          description="Leave filters empty to show all assigned groups and milestones. Choose an archived term to view or export its grades."
        />
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <Select
              label="Academic Term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            >
              <option value="">All terms</option>
              {termOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {archivedTerms.map((item) => (
                <option key={item} value={item}>
                  {item} (archived)
                </option>
              ))}
            </Select>
            <Select
              label="Course Code"
              value={courseCode}
              onChange={(event) => setCourseCode(event.target.value)}
            >
              <option value="">All courses</option>
              {courseOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>

        {isLoading ? (
          <CardContent>
            <LoadingState title="Loading grading matrix..." />
          </CardContent>
        ) : groupedData.length > 0 ? (
          <>
            <CardContent className="border-t border-border">
              <div className="grid grid-cols-4 gap-3 max-[860px]:grid-cols-2 max-[520px]:grid-cols-1">
                <div className="rounded-xl border border-border bg-background p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Groups
                  </div>
                  <div className="mt-1 text-2xl font-bold text-foreground">
                    {matrixSummary.groupCount}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-background p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Milestones
                  </div>
                  <div className="mt-1 text-2xl font-bold text-foreground">
                    {matrixSummary.milestoneCount}
                  </div>
                </div>
                <div className="rounded-xl border border-green-200 bg-green-50/70 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-green-800">
                    Graded cells
                  </div>
                  <div className="mt-1 text-2xl font-bold text-green-900">
                    {matrixSummary.gradedCount}
                  </div>
                </div>
                <div className="rounded-xl border border-yellow-200 bg-yellow-50/70 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-yellow-800">
                    Ungraded cells
                  </div>
                  <div className="mt-1 text-2xl font-bold text-yellow-900">
                    {matrixSummary.ungradedCount}
                  </div>
                </div>
              </div>
            </CardContent>

            {/*
              The page scrolls the matrix (one scrollbar, nothing hidden at the bottom of the window)
              and the header row sticks to the top of the window. Only when the columns do not fit
              does the matrix get its own horizontal scrollbar.
            */}
            <div
              className={cn("border-t border-border", matrixOverflows && "overflow-x-auto")}
              data-testid="grading-matrix-scroll"
              ref={matrixRef}
            >
            <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
              <thead>
                <tr>
                  <th className="sticky top-0 left-0 z-30 w-52 max-[960px]:top-16 border-b border-r border-border bg-background px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted shadow-[8px_0_12px_-12px_rgba(15,23,42,0.45)]">
                    Group
                  </th>
                  {milestonesList.map((m) => (
                    <th className="sticky top-0 z-20 min-w-44 max-[960px]:top-16 border-b border-border bg-background px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted" key={m.milestoneId}>
                      {m.milestoneTitle}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm">
                {groupedData.map((row) => (
                  <tr className="group odd:bg-surface even:bg-background hover:bg-orange-50" key={row.groupId}>
                    <td className="sticky left-0 z-10 border-r border-b border-border bg-inherit px-4 py-3 font-bold text-foreground shadow-[8px_0_12px_-12px_rgba(15,23,42,0.45)]">
                      <div className="max-w-44 break-words">{row.groupName}</div>
                      <div className="mt-1 text-xs font-normal text-muted">{row.groupNo}</div>
                      {Object.values(row.milestones).some((status) => status.termClosed) && (
                        <Badge className="mt-1" size="sm" tone="neutral">
                          {Object.values(row.milestones).some((status) => status.archived) ? "Archived" : "Term closed"}
                        </Badge>
                      )}
                    </td>

                    {milestonesList.map((m) => {
                      const status = row.milestones[m.milestoneId];
                      if (!status) {
                        return (
                          <td className="border-b border-border px-4 py-3 text-xs text-muted" key={m.milestoneId}>
                            <span className="inline-flex rounded-full border border-border bg-background px-2 py-1 italic">
                              No timeline setup
                            </span>
                          </td>
                        );
                      }
                      const scoreLabel =
                        status.graded && status.score !== null
                          ? `${formatMatrixScore(status.score)}${
                              status.maxScoreSnapshot !== null
                                ? `/${formatMatrixScore(status.maxScoreSnapshot)}`
                                : ""
                            }`
                          : null;

                      return (
                        <td className="border-b border-border px-4 py-3 align-top" key={m.milestoneId}>
                          {/* Wraps in narrow columns, so the matrix fits the page without its own scrollbar. */}
                          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-sm transition-colors group-hover:border-orange-200 group-hover:bg-orange-50/40">
                            <div className="flex min-w-0 flex-wrap items-center gap-1">
                              {status.graded ? (
                                <Badge tone="success" size="sm" icon={<CheckCircle size={12} />} className="justify-start">
                                  Graded
                                </Badge>
                              ) : (
                                <Badge tone="warning" size="sm" icon={<AlertCircle size={12} />} className="justify-start">
                                  Ungraded
                                </Badge>
                              )}

                              {status.submitted && (
                                <Badge tone="brand" size="sm" icon={<FileText size={12} />} className="justify-start">
                                  Submitted
                                </Badge>
                              )}

                              {status.attendance && (
                                <span title="Checkpoint attendance">
                                  <Badge
                                    className="justify-start"
                                    size="sm"
                                    tone={status.attendance.attended < status.attendance.total ? "warning" : "neutral"}
                                  >
                                    {status.attendance.attended}/{status.attendance.total} attended
                                  </Badge>
                                </span>
                              )}

                              {status.late && (
                                <Badge tone="danger" size="sm">
                                  Late
                                </Badge>
                              )}
                            </div>

                            {scoreLabel && (
                              <div
                                className="shrink-0 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-sm font-extrabold text-green-900"
                                title="Group score"
                              >
                                {typeof status.moderatedScore !== "number" ? (
                                  scoreLabel
                                ) : (
                                  <span className="grid gap-0.5 text-xs">
                                    <span className="font-semibold">Before {scoreLabel}</span>
                                    <span>
                                      After {formatMatrixScore(status.moderatedScore)}
                                      {status.maxScoreSnapshot !== null && `/${formatMatrixScore(status.maxScoreSnapshot)}`}
                                    </span>
                                  </span>
                                )}
                              </div>
                            )}

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                setActiveGradeModal({
                                  groupId: row.groupId,
                                  groupName: row.groupName,
                                  milestoneId: m.milestoneId,
                                  milestoneTitle: m.milestoneTitle,
                                  readOnly: status.termClosed,
                                })
                              }
                              className="h-8 shrink-0 !border-orange-500 !bg-orange-500 px-3 text-xs font-bold !text-white shadow-sm hover:!border-orange-600 hover:!bg-orange-600"
                            >
                              {status.termClosed ? <Eye className="size-3" /> : <Edit3 className="size-3" />}
                              <span>{status.termClosed ? "View" : "Grade"}</span>
                            </Button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        ) : (
          <CardContent>
            <EmptyState
              title="No groups found"
              description="No student groups are assigned to you for this term and course."
            />
          </CardContent>
        )}
      </Card>

      {activeGradeModal && (
        <GradeModal
          groupId={activeGradeModal.groupId}
          groupName={activeGradeModal.groupName}
          milestoneId={activeGradeModal.milestoneId}
          milestoneTitle={activeGradeModal.milestoneTitle}
          readOnly={activeGradeModal.readOnly}
          onClose={() => setActiveGradeModal(null)}
        />
      )}
    </div>
  );
}
