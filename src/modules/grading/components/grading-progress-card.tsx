"use client";

import { ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Badge, Button, Card, CardContent, CardHeader, EmptyState, LoadingState } from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import { useGradingProgress } from "../hooks";
import type { GradingProgressCourse, GradingProgressMilestone, UngradedReason } from "../types";

export const UNGRADED_REASON_LABELS: Record<UngradedReason, string> = {
  CHANGES_REQUESTED: "Changes requested",
  CONTRIBUTIONS_MISSING: "Contributions missing",
  READY_TO_GRADE: "Ready to grade",
};

const REASON_TONES: Record<UngradedReason, "success" | "danger" | "warning"> = {
  CHANGES_REQUESTED: "danger",
  CONTRIBUTIONS_MISSING: "warning",
  READY_TO_GRADE: "success",
};

const REASON_HINTS: Record<UngradedReason, string> = {
  CHANGES_REQUESTED: "A member asked the leader to change the split; the leader must save a new one.",
  CONTRIBUTIONS_MISSING: "The leader has not entered every member's percentage yet.",
  READY_TO_GRADE: "The split is saved and nobody objected: the instructor can grade now.",
};

const REASON_ORDER: UngradedReason[] = ["READY_TO_GRADE", "CHANGES_REQUESTED", "CONTRIBUTIONS_MISSING"];

const tileGridClassName = "grid grid-cols-2 gap-3 min-[900px]:grid-cols-4";

function percent(done: number, total: number) {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function reasonCount(milestone: GradingProgressMilestone, reason: UngradedReason) {
  if (reason === "READY_TO_GRADE") return milestone.readyToGrade;
  if (reason === "CHANGES_REQUESTED") return milestone.changesRequested;
  return milestone.contributionsMissing;
}

function tileKey(milestone: GradingProgressMilestone) {
  return `${milestone.standard ? "standard" : "other"}:${milestone.title}`;
}

function ProgressBar({ done, label, total }: { done: number; label: string; total: number }) {
  const value = percent(done, total);
  return (
    <div
      aria-label={label}
      aria-valuemax={total}
      aria-valuemin={0}
      aria-valuenow={done}
      className="h-2 w-full overflow-hidden rounded-full bg-border"
      role="progressbar"
    >
      <div
        className={value === 100 ? "h-full bg-green-600" : "h-full bg-brand-secondary"}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function MilestoneTile({
  courseCode,
  milestone,
  onSelect,
  selected,
}: {
  courseCode: string;
  milestone: GradingProgressMilestone;
  onSelect: () => void;
  selected: boolean;
}) {
  const ungraded = milestone.totalGroups - milestone.gradedGroups;
  return (
    <button
      aria-label={`${courseCode} ${milestone.title}: ${milestone.gradedGroups} of ${milestone.totalGroups} groups graded`}
      aria-pressed={selected}
      className={cn(
        "grid min-w-0 content-start gap-2 rounded-xl border bg-surface p-3 text-left transition-colors hover:border-brand-secondary",
        milestone.finalMilestone ? "border-2 border-brand-primary" : "border-border",
        selected && "bg-background ring-2 ring-brand-secondary",
      )}
      onClick={onSelect}
      type="button"
    >
      <span className="flex min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 break-words text-sm font-semibold text-foreground">{milestone.title}</span>
        {milestone.finalMilestone && (
          <Badge size="sm" tone="brand">
            Final
          </Badge>
        )}
      </span>
      {milestone.totalGroups === 0 ? (
        <span className="text-sm text-muted">No groups yet</span>
      ) : (
        <>
          <span className="flex items-baseline gap-1.5">
            <strong className="text-2xl leading-none text-foreground">
              {milestone.gradedGroups}/{milestone.totalGroups}
            </strong>
            <span className="text-xs text-muted">graded · {percent(milestone.gradedGroups, milestone.totalGroups)}%</span>
          </span>
          <ProgressBar
            done={milestone.gradedGroups}
            label={`${courseCode} ${milestone.title} graded ${milestone.gradedGroups} of ${milestone.totalGroups}`}
            total={milestone.totalGroups}
          />
          {ungraded === 0 ? (
            <span className="text-xs font-medium text-green-800">All graded</span>
          ) : (
            <span className="grid gap-1">
              <span className="text-xs font-medium text-foreground">{ungraded} not graded</span>
              <span className="flex flex-wrap gap-1">
                {REASON_ORDER.filter((reason) => reasonCount(milestone, reason) > 0).map((reason) => (
                  <Badge key={reason} size="sm" title={REASON_HINTS[reason]} tone={REASON_TONES[reason]}>
                    {reasonCount(milestone, reason)} {UNGRADED_REASON_LABELS[reason].toLowerCase()}
                  </Badge>
                ))}
              </span>
            </span>
          )}
        </>
      )}
    </button>
  );
}

function MilestoneDetails({ milestone }: { milestone: GradingProgressMilestone }) {
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-background p-4 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <h4 className="m-0 mb-2 text-xs font-semibold uppercase text-muted">{milestone.title} · by instructor</h4>
        {milestone.instructors.length === 0 ? (
          <p className="m-0 text-sm text-muted">No groups.</p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {milestone.instructors.map((instructor) => (
              <li className="grid gap-1" key={instructor.instructorId}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words text-foreground">
                    {instructor.instructorName ?? "Unnamed"}
                    {instructor.instructorCode && <span className="text-muted"> · {instructor.instructorCode}</span>}
                  </span>
                  <span className="shrink-0 font-medium text-foreground">
                    {instructor.gradedGroups}/{instructor.totalGroups}
                  </span>
                </div>
                <ProgressBar
                  done={instructor.gradedGroups}
                  label={`${instructor.instructorName ?? "Instructor"} graded ${instructor.gradedGroups} of ${instructor.totalGroups}`}
                  total={instructor.totalGroups}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="min-w-0">
        <h4 className="m-0 mb-2 text-xs font-semibold uppercase text-muted">
          Not graded yet ({milestone.ungradedGroups.length})
        </h4>
        {milestone.ungradedGroups.length === 0 ? (
          <p className="m-0 text-sm text-green-800">Every group is graded.</p>
        ) : (
          <div className="max-h-80 overflow-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="py-1.5 pr-3 font-medium">Group</th>
                  <th className="py-1.5 pr-3 font-medium">Instructor</th>
                  <th className="py-1.5 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody>
                {milestone.ungradedGroups.map((group) => (
                  <tr className="border-b border-border last:border-0" key={group.groupId}>
                    <td className="py-1.5 pr-3">
                      <span className="font-medium text-foreground">{group.groupNo ?? "—"}</span>
                      {group.groupName && <span className="block text-xs text-muted">{group.groupName}</span>}
                    </td>
                    <td className="py-1.5 pr-3 text-muted">{group.instructorName ?? "—"}</td>
                    <td className="py-1.5">
                      <Badge size="sm" title={REASON_HINTS[group.reason]} tone={REASON_TONES[group.reason]}>
                        {UNGRADED_REASON_LABELS[group.reason]}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function CourseProgress({ course }: { course: GradingProgressCourse }) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);
  const standard = course.milestones.filter((milestone) => milestone.standard);
  const others = course.milestones.filter((milestone) => !milestone.standard);
  const selected = course.milestones.find((milestone) => tileKey(milestone) === selectedKey) ?? null;

  const tile = (milestone: GradingProgressMilestone) => (
    <MilestoneTile
      courseCode={course.courseCode}
      key={tileKey(milestone)}
      milestone={milestone}
      onSelect={() => setSelectedKey(selectedKey === tileKey(milestone) ? null : tileKey(milestone))}
      selected={selectedKey === tileKey(milestone)}
    />
  );

  function toggleOthers() {
    if (showOthers && selected && !selected.standard) setSelectedKey(null);
    setShowOthers(!showOthers);
  }

  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="m-0 text-base font-bold text-foreground">{course.courseCode}</h3>
          <span className="text-sm text-muted">{course.totalGroups} active groups</span>
        </div>
        {course.groupsWithoutInstructor > 0 && (
          <p className="m-0 text-xs text-yellow-800">
            {course.groupsWithoutInstructor} group{course.groupsWithoutInstructor === 1 ? " has" : "s have"} no grading
            instructor, so no milestone applies to {course.groupsWithoutInstructor === 1 ? "it" : "them"} yet.
          </p>
        )}
      </div>

      {course.milestones.length === 0 ? (
        <p className="m-0 text-sm text-muted">No instructor has milestones in this course yet.</p>
      ) : (
        <>
          {standard.length > 0 && <div className={tileGridClassName}>{standard.map(tile)}</div>}
          {selected?.standard && <MilestoneDetails milestone={selected} />}

          {others.length > 0 && (
            <div className="grid gap-3">
              <div>
                <Button
                  aria-expanded={showOthers}
                  icon={showOthers ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  onClick={toggleOthers}
                  size="sm"
                  variant="ghost"
                >
                  Other milestones ({others.length})
                </Button>
                {showOthers && (
                  <p className="m-0 mt-1 text-xs text-muted">
                    Milestones some instructors named differently from the standard ones.
                  </p>
                )}
              </div>
              {showOthers && <div className={tileGridClassName}>{others.map(tile)}</div>}
              {showOthers && selected && !selected.standard && <MilestoneDetails milestone={selected} />}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function GradingProgressCard({ term }: { term: string }) {
  const progressQuery = useGradingProgress(term);
  const courses = progressQuery.data?.data.courses ?? [];

  return (
    <Card>
      <CardHeader
        actions={
          <Button
            disabled={!term || progressQuery.isFetching}
            icon={<RefreshCw size={15} />}
            onClick={() => void progressQuery.refetch()}
            size="sm"
            variant="ghost"
          >
            {progressQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        }
        description="Groups graded in each checkpoint and outcome, across every grading instructor. Select a milestone to see each instructor's progress and the groups not graded yet."
        title="Grading progress"
      />
      <CardContent>
        {progressQuery.isLoading ? (
          <LoadingState title="Loading grading progress" />
        ) : progressQuery.isError ? (
          <EmptyState
            description={progressQuery.error instanceof ApiError ? progressQuery.error.message : "Unable to load grading progress."}
            title="Unable to load grading progress"
          />
        ) : courses.length === 0 ? (
          <EmptyState description={`No active groups in ${term}.`} title="No groups" />
        ) : (
          <div className="grid gap-8">
            {courses.map((course) => (
              <CourseProgress course={course} key={course.courseCode} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
