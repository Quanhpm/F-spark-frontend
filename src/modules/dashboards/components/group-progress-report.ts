import type { AdminDashboardGroupProgressDto } from "../types";

/** The fields the report needs, read from the loosely typed admin group rows. */
export type ReportGroup = {
  completedTasks: number;
  courseCode: string;
  groupId: number;
  groupName: string;
  groupNo: string;
  progressPercent: number;
  projectName: string | null;
  status: string;
  term: string;
  totalTasks: number;
  updatedAt: string | null;
};

function count(...values: unknown[]) {
  const value = values.find((item) => typeof item === "number" && Number.isFinite(item));
  return typeof value === "number" ? value : 0;
}

export function toReportGroups(rows: AdminDashboardGroupProgressDto[]): ReportGroup[] {
  return rows.flatMap((row) => {
    const groupId = row.groupId ?? row.id;
    if (typeof groupId !== "number") return [];
    const groupNo = row.groupNo ?? `#${groupId}`;
    return [
      {
        completedTasks: count(row.completedTasks, row.completedTaskCount),
        courseCode: row.courseCode ?? "",
        groupId,
        groupName: row.groupName ?? row.name ?? groupNo,
        groupNo,
        progressPercent: count(row.progressPercent),
        projectName: row.projectName ?? null,
        status: row.status ?? "",
        term: row.term ?? "",
        totalTasks: count(row.totalTasks, row.totalTaskCount),
        updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
      },
    ];
  });
}

export type ProgressBucket = {
  key: string;
  label: string;
  max: number;
  min: number;
};

export const PROGRESS_BUCKETS: ProgressBucket[] = [
  { key: "0-24", label: "0–24%", max: 24, min: 0 },
  { key: "25-49", label: "25–49%", max: 49, min: 25 },
  { key: "50-74", label: "50–74%", max: 74, min: 50 },
  { key: "75-99", label: "75–99%", max: 99, min: 75 },
  { key: "100", label: "100%", max: 100, min: 100 },
];

export type ProgressReportFilters = {
  /** Empty means every course. */
  courseCode: string;
  term: string;
  threshold: number;
};

export type ProgressReport = {
  buckets: Array<ProgressBucket & { count: number; groups: ReportGroup[] }>;
  completedCount: number;
  /** Groups at or above the threshold, highest progress first. */
  meetingThreshold: ReportGroup[];
  total: number;
  withoutTasksCount: number;
};

function sameCode(left: string | null | undefined, right: string) {
  return (left ?? "").trim().toLowerCase() === right.trim().toLowerCase();
}

function byProgressDesc(left: ReportGroup, right: ReportGroup) {
  return (
    right.progressPercent - left.progressPercent ||
    right.completedTasks - left.completedTasks ||
    left.groupNo.localeCompare(right.groupNo, undefined, { numeric: true })
  );
}

export function clampThreshold(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** Active groups of the chosen term and course; archived or inactive groups are left out. */
export function filterReportGroups(
  groups: ReportGroup[],
  filters: Pick<ProgressReportFilters, "courseCode" | "term">,
) {
  return groups.filter(
    (group) =>
      group.status === "ACTIVE" &&
      sameCode(group.term, filters.term) &&
      (!filters.courseCode || sameCode(group.courseCode, filters.courseCode)),
  );
}

export function bucketFor(percent: number) {
  const value = clampThreshold(percent);
  return (
    PROGRESS_BUCKETS.find((bucket) => value >= bucket.min && value <= bucket.max) ??
    PROGRESS_BUCKETS[0]
  );
}

export function buildProgressReport(
  groups: ReportGroup[],
  filters: ProgressReportFilters,
): ProgressReport {
  const scoped = filterReportGroups(groups, filters).sort(byProgressDesc);
  const threshold = clampThreshold(filters.threshold);

  return {
    buckets: PROGRESS_BUCKETS.map((bucket) => {
      const inBucket = scoped.filter((group) => bucketFor(group.progressPercent).key === bucket.key);
      return { ...bucket, count: inBucket.length, groups: inBucket };
    }),
    completedCount: scoped.filter((group) => group.totalTasks > 0 && group.progressPercent >= 100).length,
    meetingThreshold: scoped.filter((group) => group.progressPercent >= threshold),
    total: scoped.length,
    withoutTasksCount: scoped.filter((group) => group.totalTasks === 0).length,
  };
}

/** Open terms first (in the order given), then the other terms that have groups, most recently active first. */
export function reportTermOptions(groups: ReportGroup[], openTerms: string[]) {
  const latestActivity = new Map<string, number>();
  for (const group of groups) {
    if (!group.term) continue;
    const updated = (group.updatedAt && Date.parse(group.updatedAt)) || 0;
    latestActivity.set(group.term, Math.max(latestActivity.get(group.term) ?? 0, updated));
  }
  const others = [...latestActivity.keys()]
    .filter((term) => !openTerms.some((open) => sameCode(open, term)))
    .sort((left, right) => (latestActivity.get(right) ?? 0) - (latestActivity.get(left) ?? 0));
  return [...openTerms, ...others];
}

export function reportCourseOptions(groups: ReportGroup[], term: string) {
  return [
    ...new Set(
      groups
        .filter((group) => group.status === "ACTIVE" && sameCode(group.term, term))
        .map((group) => group.courseCode)
        .filter(Boolean),
    ),
  ].sort();
}
