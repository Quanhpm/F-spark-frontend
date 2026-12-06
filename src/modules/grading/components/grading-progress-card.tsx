"use client";

import { ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { Fragment, useState } from "react";

import { Badge, Button, Card, CardContent, CardHeader, EmptyState, LoadingState } from "@/shared/components";
import { ApiError } from "@/shared/lib";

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

function percent(done: number, total: number) {
  return total === 0 ? 0 : Math.round((done / total) * 100);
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

function Count({ reason, value }: { reason: UngradedReason; value: number }) {
  return value === 0 ? (
    <span className="text-muted">0</span>
  ) : (
    <Badge size="sm" tone={REASON_TONES[reason]}>
      {value}
    </Badge>
  );
}

function MilestoneDetails({ milestone }: { milestone: GradingProgressMilestone }) {
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-background p-4 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <h4 className="m-0 mb-2 text-xs font-semibold uppercase text-muted">By instructor</h4>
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
                      <Badge size="sm" tone={REASON_TONES[group.reason]}>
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
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section className="grid gap-2">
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
      {course.milestones.length === 0 ? (
        <p className="m-0 text-sm text-muted">No instructor has milestones in this course yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="py-2 pr-3 font-medium">Milestone</th>
                <th className="w-56 py-2 pr-3 font-medium">Graded</th>
                <th className="py-2 pr-3 font-medium">{UNGRADED_REASON_LABELS.READY_TO_GRADE}</th>
                <th className="py-2 pr-3 font-medium">{UNGRADED_REASON_LABELS.CHANGES_REQUESTED}</th>
                <th className="py-2 pr-3 font-medium">{UNGRADED_REASON_LABELS.CONTRIBUTIONS_MISSING}</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {course.milestones.map((milestone) => {
                const expanded = open === milestone.title;
                return (
                  <Fragment key={milestone.title}>
                    <tr className="border-b border-border">
                      <td className="py-2 pr-3 font-medium text-foreground">{milestone.title}</td>
                      <td className="py-2 pr-3">
                        <div className="grid gap-1">
                          <span className="text-foreground">
                            <strong>{milestone.gradedGroups}</strong>/{milestone.totalGroups} groups
                            <span className="text-muted"> · {percent(milestone.gradedGroups, milestone.totalGroups)}%</span>
                          </span>
                          <ProgressBar
                            done={milestone.gradedGroups}
                            label={`${course.courseCode} ${milestone.title} graded ${milestone.gradedGroups} of ${milestone.totalGroups}`}
                            total={milestone.totalGroups}
                          />
                        </div>
                      </td>
                      <td className="py-2 pr-3"><Count reason="READY_TO_GRADE" value={milestone.readyToGrade} /></td>
                      <td className="py-2 pr-3"><Count reason="CHANGES_REQUESTED" value={milestone.changesRequested} /></td>
                      <td className="py-2 pr-3"><Count reason="CONTRIBUTIONS_MISSING" value={milestone.contributionsMissing} /></td>
                      <td className="py-2 text-right">
                        <Button
                          aria-expanded={expanded}
                          aria-label={`${expanded ? "Hide" : "Show"} details for ${course.courseCode} ${milestone.title}`}
                          icon={expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          onClick={() => setOpen(expanded ? null : milestone.title)}
                          size="sm"
                          variant="ghost"
                        >
                          Details
                        </Button>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-border">
                        <td className="py-3" colSpan={6}>
                          <MilestoneDetails milestone={milestone} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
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
        description="How many groups each checkpoint and outcome has graded, across every grading instructor. Ready to grade: the split is saved and nobody objected. Changes requested: a member asked the leader to change the split. Contributions missing: the leader has not entered every member's percentage."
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
          <div className="grid gap-6">
            {courses.map((course) => (
              <CourseProgress course={course} key={course.courseCode} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
