import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AdminDashboardGroupProgressDto } from "../types";
import { AdminGroupProgressReport } from "./admin-group-progress-report";
import { buildProgressReport, reportTermOptions, toReportGroups } from "./group-progress-report";

function row(
  groupId: number,
  progressPercent: number,
  extra: Partial<AdminDashboardGroupProgressDto> = {},
): AdminDashboardGroupProgressDto {
  return {
    completedTasks: Math.round(progressPercent / 10),
    courseCode: "EXE101",
    groupId,
    groupName: `Team ${groupId}`,
    groupNo: `G${groupId}`,
    progressPercent,
    projectName: `Project ${groupId}`,
    status: "ACTIVE",
    term: "FA26",
    totalTasks: progressPercent === 0 ? 0 : 10,
    updatedAt: "2026-11-20T00:00:00Z",
    ...extra,
  };
}

const rows = [
  row(1, 100),
  row(2, 60),
  row(3, 50, { courseCode: "EXE201" }),
  row(4, 30),
  row(5, 0),
  row(6, 90, { status: "INACTIVE" }),
  row(7, 80, { term: "SU26", updatedAt: "2026-07-01T00:00:00Z" }),
];

vi.mock("../hooks", () => ({
  useAdminDashboardGroups: () => ({ data: { data: rows }, isError: false, isLoading: false }),
}));

vi.mock("@/modules/feedback", () => ({
  useAvailableAcademicTerms: () => ({ data: { data: [{ code: "FA26" }] } }),
}));

describe("group progress report", () => {
  const groups = toReportGroups(rows);

  it("counts the active groups of the term at or above the threshold", () => {
    const report = buildProgressReport(groups, { courseCode: "", term: "FA26", threshold: 50 });

    expect(report.total).toBe(5);
    expect(report.meetingThreshold.map((group) => group.groupNo)).toEqual(["G1", "G2", "G3"]);
    expect(report.completedCount).toBe(1);
    expect(report.withoutTasksCount).toBe(1);
    expect(report.buckets.map((bucket) => bucket.count)).toEqual([1, 1, 2, 0, 1]);
  });

  it("narrows to one course and ignores inactive groups and other terms", () => {
    const report = buildProgressReport(groups, { courseCode: "exe201", term: "fa26", threshold: 0 });
    expect(report.meetingThreshold.map((group) => group.groupNo)).toEqual(["G3"]);
  });

  it("lists open terms first, then the others by latest activity", () => {
    expect(reportTermOptions(groups, ["FA26"])).toEqual(["FA26", "SU26"]);
    expect(reportTermOptions(groups, [])).toEqual(["FA26", "SU26"]);
  });

  it("answers how many groups are above a level and which ones", () => {
    render(<AdminGroupProgressReport />);

    expect(screen.getByText("3/5")).toBeInTheDocument();
    const table = () => screen.getAllByRole("table")[0];
    expect(within(table()).getByText("G1 – Team 1")).toBeInTheDocument();
    expect(within(table()).queryByText("G4 – Team 4")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Progress at least (%)"), { target: { value: "70" } });
    expect(screen.getByText("1/5")).toBeInTheDocument();
    expect(within(table()).queryByText("G2 – Team 2")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /25–49%/ }));
    expect(screen.getByText("Groups at 25–49%")).toBeInTheDocument();
    expect(within(table()).getByText("G4 – Team 4")).toBeInTheDocument();
  });
});
