import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StudentDashboardPage } from "./student-dashboard-page";

const milestone = { deadlineAt: null, graded: false, late: null, submissionStatus: null, submitted: false, submittedAt: null };

vi.mock("@/modules/groups", () => ({
  getGroupMentors: () => [],
  resolveActiveGroup: (groups: unknown[]) => groups[0] ?? null,
  useActiveGroupStore: (selector: (state: unknown) => unknown) => selector({ activeGroupId: 7 }),
}));

vi.mock("../hooks", () => ({
  useStudentDashboardProgress: () => ({
    data: {
      data: {
        checkpoints: [],
        groups: [{ courseCode: "EXE101", groupId: 7, groupName: "Alpha", groupNo: "G7", progressPercent: 0, status: "ACTIVE", term: "FA26" }],
        stats: { completedTasks: 0, overdueTasks: 0, progressPercent: 0, totalTasks: 0 },
      },
    },
  }),
  useStudentDashboardProjects: () => ({ data: { data: [] } }),
  useStudentMilestoneDashboard: () => ({
    data: {
      data: [
        { ...milestone, milestoneId: 1, milestoneTitle: "Checkpoint 1" },
        { ...milestone, graded: true, milestoneId: 2, milestoneTitle: "Checkpoint 2", submissionStatus: "REVIEWED", submitted: true },
      ],
    },
  }),
}));

describe("StudentDashboardPage", () => {
  it("does not tell students a checkpoint is not submitted, as they cannot submit there", () => {
    render(<StudentDashboardPage />);

    const [first, second] = ["Checkpoint 1", "Checkpoint 2"].map((title) => screen.getByText(title).closest("article"));
    expect(screen.queryByText(/not submitted/i)).not.toBeInTheDocument();
    expect(first).toHaveTextContent("Ungraded");
    // One that was submitted earlier keeps its status.
    expect(second).toHaveTextContent("REVIEWEDGraded");
  });
});
