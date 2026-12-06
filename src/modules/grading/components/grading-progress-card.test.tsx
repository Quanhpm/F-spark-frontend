import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GradingProgressDto } from "../types";
import { GradingProgressCard } from "./grading-progress-card";

const mocks = vi.hoisted(() => ({ progress: null as GradingProgressDto | null }));

vi.mock("../hooks", () => ({
  useGradingProgress: () => ({
    data: mocks.progress ? { data: mocks.progress } : undefined,
    isError: false,
    isFetching: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

function progress(): GradingProgressDto {
  return {
    courses: [
      {
        courseCode: "EXE101",
        groupsWithoutInstructor: 1,
        milestones: [
          {
            changesRequested: 1,
            contributionsMissing: 1,
            gradedGroups: 1,
            instructors: [
              { gradedGroups: 1, instructorCode: "GP1", instructorId: 1, instructorName: "Anh Instructor", totalGroups: 3 },
              { gradedGroups: 0, instructorCode: "GP2", instructorId: 2, instructorName: "Binh Instructor", totalGroups: 1 },
            ],
            readyToGrade: 1,
            title: "Checkpoint 1",
            totalGroups: 4,
            ungradedGroups: [
              { groupId: 2, groupName: "Group 98", groupNo: "98", instructorName: "Anh Instructor", reason: "READY_TO_GRADE" },
              { groupId: 3, groupName: "Group 902", groupNo: "902", instructorName: "Anh Instructor", reason: "CHANGES_REQUESTED" },
              { groupId: 4, groupName: "Group 903", groupNo: "903", instructorName: "Binh Instructor", reason: "CONTRIBUTIONS_MISSING" },
            ],
          },
          {
            changesRequested: 0,
            contributionsMissing: 0,
            gradedGroups: 3,
            instructors: [
              { gradedGroups: 3, instructorCode: "GP1", instructorId: 1, instructorName: "Anh Instructor", totalGroups: 3 },
            ],
            readyToGrade: 0,
            title: "Checkpoint 2",
            totalGroups: 3,
            ungradedGroups: [],
          },
        ],
        totalGroups: 5,
      },
    ],
    term: "FA27",
  };
}

describe("GradingProgressCard", () => {
  beforeEach(() => {
    mocks.progress = progress();
  });

  it("shows how many groups each milestone has graded and why the others are waiting", () => {
    render(<GradingProgressCard term="FA27" />);

    expect(screen.getByText("5 active groups")).toBeInTheDocument();
    expect(screen.getByText(/1 group has no grading instructor/)).toBeInTheDocument();
    const checkpoint = screen.getByText("Checkpoint 1").closest("tr")!;
    expect(within(checkpoint).getByText(/\/4 groups/)).toHaveTextContent("1/4 groups · 25%");
    expect(screen.getByRole("progressbar", { name: "EXE101 Checkpoint 1 graded 1 of 4" })).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByRole("progressbar", { name: "EXE101 Checkpoint 2 graded 3 of 3" })).toBeInTheDocument();
    // Details stay closed until asked for.
    expect(screen.queryByText("Group 902")).not.toBeInTheDocument();
  });

  it("lists each instructor's progress and the ungraded groups with their reason", () => {
    render(<GradingProgressCard term="FA27" />);
    fireEvent.click(screen.getByRole("button", { name: "Show details for EXE101 Checkpoint 1" }));

    expect(screen.getByRole("progressbar", { name: "Anh Instructor graded 1 of 3" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Binh Instructor graded 0 of 1" })).toBeInTheDocument();
    expect(screen.getByText("Not graded yet (3)")).toBeInTheDocument();
    const objected = screen.getByText("Group 902").closest("tr")!;
    expect(within(objected).getByText("Changes requested")).toBeInTheDocument();
    const missing = screen.getByText("Group 903").closest("tr")!;
    expect(within(missing).getByText("Binh Instructor")).toBeInTheDocument();
    expect(within(missing).getByText("Contributions missing")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Hide details for EXE101 Checkpoint 1" }));
    expect(screen.queryByText("Group 902")).not.toBeInTheDocument();
  });

  it("says when a milestone is fully graded", () => {
    render(<GradingProgressCard term="FA27" />);
    fireEvent.click(screen.getByRole("button", { name: "Show details for EXE101 Checkpoint 2" }));
    expect(screen.getByText("Every group is graded.")).toBeInTheDocument();
  });

  it("explains an empty term", () => {
    mocks.progress = { courses: [], term: "FA27" };
    render(<GradingProgressCard term="FA27" />);
    expect(screen.getByText("No active groups in FA27.")).toBeInTheDocument();
  });
});
