"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, Target, Users } from "lucide-react";

import { useAvailableAcademicTerms } from "@/modules/feedback";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  LoadingState,
  Select,
  TextInput,
} from "@/shared/components";
import { cn } from "@/shared/lib";

import { useAdminDashboardGroups } from "../hooks";
import {
  buildProgressReport,
  clampThreshold,
  reportCourseOptions,
  reportTermOptions,
  toReportGroups,
  type ReportGroup,
} from "./group-progress-report";

const tableHeadCellClassName =
  "border-b border-border px-4 py-3 text-left text-xs font-bold tracking-[0.04em] text-muted uppercase";
const tableCellClassName = "border-b border-border px-4 py-3 text-sm text-foreground";

function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-warm">
        <div
          className="h-full rounded-full bg-brand-primary"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <span className="w-10 text-right text-sm font-semibold tabular-nums">{percent}%</span>
    </div>
  );
}

function Metric({
  icon,
  label,
  note,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  note?: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-background p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-warm text-brand-primary">
        {icon}
      </span>
      <div className="grid min-w-0 gap-1">
        <span className="text-sm text-muted">{label}</span>
        <strong className="text-2xl text-foreground">{value}</strong>
        {note && <span className="text-xs text-muted">{note}</span>}
      </div>
    </div>
  );
}

function groupLabel(group: ReportGroup) {
  return group.groupName && group.groupName !== group.groupNo
    ? `${group.groupNo} – ${group.groupName}`
    : group.groupNo;
}

export function AdminGroupProgressReport() {
  const groupsQuery = useAdminDashboardGroups();
  const openTermsQuery = useAvailableAcademicTerms();
  const [termChoice, setTermChoice] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [thresholdInput, setThresholdInput] = useState("50");
  const [bucketKey, setBucketKey] = useState<string | null>(null);

  const groups = useMemo(() => toReportGroups(groupsQuery.data?.data ?? []), [groupsQuery.data]);
  const termOptions = useMemo(
    () => reportTermOptions(groups, (openTermsQuery.data?.data ?? []).map((term) => term.code)),
    [groups, openTermsQuery.data],
  );
  const term = termChoice || termOptions[0] || "";
  const courseOptions = useMemo(() => reportCourseOptions(groups, term), [groups, term]);
  const threshold = clampThreshold(Number(thresholdInput));
  const report = useMemo(
    () => buildProgressReport(groups, { courseCode, term, threshold }),
    [courseCode, groups, term, threshold],
  );
  const selectedBucket = report.buckets.find((bucket) => bucket.key === bucketKey) ?? null;
  const rows = selectedBucket ? selectedBucket.groups : report.meetingThreshold;
  const largestBucket = Math.max(1, ...report.buckets.map((bucket) => bucket.count));
  const tableTitle = selectedBucket
    ? `Groups at ${selectedBucket.label}`
    : `Groups at or above ${threshold}%`;

  return (
    <Card>
      <CardHeader
        description="How many groups have reached a progress level, and which ones. Progress is the share of a group's tasks marked Done."
        title="Group progress report"
      />
      <CardContent className="grid gap-5">
        <div className="grid grid-cols-[minmax(150px,1fr)_minmax(150px,1fr)_140px] items-end gap-3 max-[760px]:grid-cols-[minmax(0,1fr)]">
          <Select
            label="Academic term"
            onChange={(event) => {
              setTermChoice(event.target.value);
              setCourseCode("");
              setBucketKey(null);
            }}
            value={term}
          >
            {termOptions.length === 0 && <option value="">No terms</option>}
            {termOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <Select
            label="Course"
            onChange={(event) => {
              setCourseCode(event.target.value);
              setBucketKey(null);
            }}
            value={courseCode}
          >
            <option value="">All courses</option>
            {courseOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <TextInput
            label="Progress at least (%)"
            max="100"
            min="0"
            onChange={(event) => {
              setThresholdInput(event.target.value);
              setBucketKey(null);
            }}
            type="number"
            value={thresholdInput}
          />
        </div>

        {groupsQuery.isLoading ? (
          <LoadingState className="min-h-44" title="Loading group progress" />
        ) : groupsQuery.isError ? (
          <EmptyState
            className="min-h-44"
            description="The group list could not be loaded."
            title="Progress report unavailable"
          />
        ) : report.total === 0 ? (
          <EmptyState
            className="min-h-44"
            description="There are no active groups for this term and course."
            title="No groups"
          />
        ) : (
          <>
            <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[620px]:grid-cols-[minmax(0,1fr)]">
              <Metric icon={<Users size={20} />} label="Active groups" value={report.total} />
              <Metric
                icon={<Target size={20} />}
                label={`At or above ${threshold}%`}
                note={`${Math.round((report.meetingThreshold.length * 100) / report.total)}% of groups`}
                value={`${report.meetingThreshold.length}/${report.total}`}
              />
              <Metric icon={<CheckCircle2 size={20} />} label="Completed (100%)" value={report.completedCount} />
              <Metric
                icon={<CircleDashed size={20} />}
                label="No tasks yet"
                note="Counted as 0%"
                value={report.withoutTasksCount}
              />
            </div>

            <div className="grid gap-2">
              <h3 className="m-0 text-sm font-bold text-foreground">Groups by progress</h3>
              {report.buckets.map((bucket) => {
                const selected = bucket.key === bucketKey;
                return (
                  <button
                    aria-pressed={selected}
                    className={cn(
                      "grid cursor-pointer grid-cols-[72px_minmax(0,1fr)_64px] items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
                      selected
                        ? "border-brand-secondary bg-surface-warm"
                        : "border-transparent hover:bg-surface-warm",
                    )}
                    key={bucket.key}
                    onClick={() => setBucketKey(selected ? null : bucket.key)}
                    type="button"
                  >
                    <span className="text-sm font-semibold text-foreground">{bucket.label}</span>
                    <span className="h-3 overflow-hidden rounded-full bg-background">
                      <span
                        className="block h-full rounded-full bg-brand-primary"
                        style={{ width: `${(bucket.count * 100) / largestBucket}%` }}
                      />
                    </span>
                    <span className="text-right text-sm text-muted tabular-nums">
                      {bucket.count} {bucket.count === 1 ? "group" : "groups"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 overflow-hidden rounded-xl border border-border">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <h3 className="m-0 text-sm font-bold text-foreground">{tableTitle}</h3>
                <Badge tone="brand">
                  {rows.length} {rows.length === 1 ? "group" : "groups"}
                </Badge>
              </div>
              {rows.length === 0 ? (
                <p className="m-0 px-4 py-5 text-sm text-muted">No groups in this range.</p>
              ) : (
                <>
                  <div className="overflow-x-auto max-[760px]:hidden">
                    <table className="w-full min-w-[640px] border-collapse [&_tbody_tr:last-child_td]:border-b-0">
                      <thead>
                        <tr>
                          <th className={tableHeadCellClassName}>Group</th>
                          <th className={tableHeadCellClassName}>Course</th>
                          <th className={tableHeadCellClassName}>Project</th>
                          <th className={tableHeadCellClassName}>Tasks done</th>
                          <th className={tableHeadCellClassName}>Progress</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((group) => (
                          <tr key={group.groupId}>
                            <td className={cn(tableCellClassName, "font-medium")}>{groupLabel(group)}</td>
                            <td className={tableCellClassName}>{group.courseCode}</td>
                            <td className={tableCellClassName}>{group.projectName || "-"}</td>
                            <td className={cn(tableCellClassName, "tabular-nums")}>
                              {group.completedTasks}/{group.totalTasks}
                            </td>
                            <td className={tableCellClassName}>
                              <ProgressBar percent={group.progressPercent} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="hidden min-w-0 gap-3 p-3 max-[760px]:grid">
                    {rows.map((group) => (
                      <article
                        className="grid min-w-0 gap-2 rounded-xl border border-border bg-background p-3.5"
                        key={group.groupId}
                      >
                        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                          <strong className="min-w-0 flex-1 break-words text-sm text-foreground">
                            {groupLabel(group)}
                          </strong>
                          <Badge>{group.courseCode}</Badge>
                        </div>
                        <span className="break-words text-xs text-muted">
                          {group.projectName || "No project name"} · {group.completedTasks}/{group.totalTasks} tasks done
                        </span>
                        <ProgressBar percent={group.progressPercent} />
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
