import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminDashboardTimelineQuery } from "../types";
import { AdminDashboardPage } from "./admin-dashboard-page";

const timelineCalls: AdminDashboardTimelineQuery[] = [];

function idleQuery<T>(data: T) {
  return { data: { data }, error: null, isError: false, isFetching: false, isLoading: false };
}

vi.mock("./admin-overview-section", () => ({ AdminOverviewSection: () => null }));
vi.mock("./admin-group-progress-report", () => ({ AdminGroupProgressReport: () => null }));
vi.mock("@/modules/groups", () => ({ getGroupMentors: () => [] }));

vi.mock("../hooks", () => ({
  useAdminDashboard: () => ({
    executionStatusQuery: idleQuery({ stats: { totalMeetings: 42 } }),
    groupsQuery: idleQuery([]),
    mentorsQuery: idleQuery([]),
    projectsQuery: idleQuery([]),
  }),
  useAdminDashboardTimeline: (query: AdminDashboardTimelineQuery) => {
    timelineCalls.push(query);
    const past = query.scope === "PAST";
    return idleQuery({
      content: [
        {
          endAt: "2026-12-22T08:00:00Z",
          groupName: past ? "Past team" : `Upcoming team page ${(query.page ?? 0) + 1}`,
          groupNo: "1",
          id: 1,
          mentorName: "Mentor One",
          startAt: "2026-12-22T07:00:00Z",
          status: past ? "COMPLETED" : "SCHEDULED",
        },
      ],
      hasNext: !past && (query.page ?? 0) === 0,
      hasPrevious: (query.page ?? 0) > 0,
      number: query.page ?? 0,
      numberOfElements: 1,
      page: query.page ?? 0,
      size: 10,
      totalElements: past ? 1 : 11,
      totalPages: past ? 1 : 2,
    });
  },
}));

beforeEach(() => {
  timelineCalls.length = 0;
});

describe("AdminDashboardPage timeline", () => {
  it("pages upcoming meetings and resets to the first page when switching to past", () => {
    render(<AdminDashboardPage />);

    expect(timelineCalls.at(-1)).toEqual({ page: 0, scope: "UPCOMING", size: 10 });
    expect(screen.getAllByText("Upcoming team page 1").length).toBeGreaterThan(0);
    expect(screen.getByText(/Page 1 of 2 · 11 meetings/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(timelineCalls.at(-1)).toEqual({ page: 1, scope: "UPCOMING", size: 10 });
    expect(screen.getAllByText("Upcoming team page 2").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Past" }));
    expect(timelineCalls.at(-1)).toEqual({ page: 0, scope: "PAST", size: 10 });
    expect(screen.getAllByText("Past team").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.getByRole("button", { name: "Past" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("counts every mentor meeting from the execution status, not the loaded page", () => {
    render(<AdminDashboardPage />);

    expect(screen.getByText("42 mentor meetings in total")).toBeTruthy();
  });
});
