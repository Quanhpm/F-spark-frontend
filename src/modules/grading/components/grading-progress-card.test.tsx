import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GradingProgressDto, GradingProgressMilestone } from "../types";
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

function milestone(title: string, changes: Partial<GradingProgressMilestone> = {}): GradingProgressMilestone {
  return {
    changesRequested: 0,
    contributionsMissing: 0,
    finalMilestone: false,
    gradedGroups: 0,
    instructors: [],
    readyToGrade: 0,
    standard: true,
    title,
    totalGroups: 0,
    ungradedGroups: [],
    ...changes,
  };
}

function progress(): GradingProgressDto {
  return {
    courses: [
      {
        courseCode: "EXE101",
        groupsWithoutInstructor: 1,
        milestones: [
          milestone("Checkpoint 1", {
            changesRequested: 1,
            contributionsMissing: 2,
            gradedGroups: 1,
            instructors: [
              { gradedGroups: 1, instructorCode: "GP1", instructorId: 1, instructorName: "Anh Instructor", totalGroups: 3 },
              { gradedGroups: 0, instructorCode: "GP2", instructorId: 2, instructorName: "Binh Instructor", totalGroups: 1 },
            ],
            totalGroups: 4,
            ungradedGroups: [
              { groupId: 2, groupName: "Group 98", groupNo: "98", instructorName: "Anh Instructor", reason: "CONTRIBUTIONS_MISSING" },
              { groupId: 3, groupName: "Group 902", groupNo: "902", instructorName: "Anh Instructor", reason: "CHANGES_REQUESTED" },
              { groupId: 4, groupName: "Group 903", groupNo: "903", instructorName: "Binh Instructor", reason: "CONTRIBUTIONS_MISSING" },
            ],
          }),
          milestone("Checkpoint 2", {
            gradedGroups: 3,
            instructors: [
              { gradedGroups: 3, instructorCode: "GP1", instructorId: 1, instructorName: "Anh Instructor", totalGroups: 3 },
            ],
            totalGroups: 3,
          }),
          milestone("Checkpoint 3"),
          milestone("Checkpoint 4", { finalMilestone: true }),
          milestone("MVP demo", { contributionsMissing: 2, standard: false, totalGroups: 2 }),
        ],
        totalGroups: 5,
      },
    ],
    term: "FA27",
  };
}

const tile = (name: RegExp) => screen.getByRole("button", { name });

describe("GradingProgressCard", () => {
  beforeEach(() => {
    mocks.progress = progress();
  });

  it("sums up every standard milestone with only the reasons that apply", () => {
    render(<GradingProgressCard term="FA27" />);

    expect(screen.getByText("5 active groups")).toBeInTheDocument();
    expect(screen.getByText(/1 group has no grading instructor/)).toBeInTheDocument();
    const checkpoint1 = tile(/^EXE101 Checkpoint 1:/);
    expect(checkpoint1).toHaveAccessibleName("EXE101 Checkpoint 1: 1 of 4 groups graded");
    expect(within(checkpoint1).getByText("1/4")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("3 not graded")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("1 changes requested")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("2 contributions missing")).toBeInTheDocument();
    expect(within(checkpoint1).queryByText(/ready to grade/)).not.toBeInTheDocument();

    expect(within(tile(/^EXE101 Checkpoint 2:/)).getByText("All graded")).toBeInTheDocument();
    expect(within(tile(/^EXE101 Checkpoint 3:/)).getByText("No groups yet")).toBeInTheDocument();
    expect(within(tile(/^EXE101 Checkpoint 4:/)).getByText("Final")).toBeInTheDocument();
    expect(within(checkpoint1).queryByText("Final")).not.toBeInTheDocument();
  });

  it("opens a milestone's instructors and ungraded groups from its tile", () => {
    render(<GradingProgressCard term="FA27" />);
    expect(screen.queryByText("Group 902")).not.toBeInTheDocument();

    fireEvent.click(tile(/^EXE101 Checkpoint 1:/));
    expect(tile(/^EXE101 Checkpoint 1:/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("progressbar", { name: "Anh Instructor graded 1 of 3" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Binh Instructor graded 0 of 1" })).toBeInTheDocument();
    expect(screen.getByText("Not graded yet (3)")).toBeInTheDocument();
    const objected = screen.getByText("Group 902").closest("tr")!;
    expect(within(objected).getByText("Changes requested")).toBeInTheDocument();
    const missing = screen.getByText("Group 903").closest("tr")!;
    expect(within(missing).getByText("Binh Instructor")).toBeInTheDocument();

    // Another tile replaces the details; the same tile closes them.
    fireEvent.click(tile(/^EXE101 Checkpoint 2:/));
    expect(screen.queryByText("Group 902")).not.toBeInTheDocument();
    expect(screen.getByText("Every group is graded.")).toBeInTheDocument();
    fireEvent.click(tile(/^EXE101 Checkpoint 2:/));
    expect(screen.queryByText("Every group is graded.")).not.toBeInTheDocument();
  });

  it("keeps milestones named differently out of the way until asked for", () => {
    render(<GradingProgressCard term="FA27" />);
    expect(screen.queryByRole("button", { name: /^EXE101 MVP demo:/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Other milestones (1)" }));
    fireEvent.click(tile(/^EXE101 MVP demo:/));
    expect(screen.getByText("MVP demo · by instructor")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Other milestones (1)" }));
    expect(screen.queryByRole("button", { name: /^EXE101 MVP demo:/ })).not.toBeInTheDocument();
    expect(screen.queryByText("MVP demo · by instructor")).not.toBeInTheDocument();
  });

  it("explains an empty term", () => {
    mocks.progress = { courses: [], term: "FA27" };
    render(<GradingProgressCard term="FA27" />);
    expect(screen.getByText("No active groups in FA27.")).toBeInTheDocument();
  });
});
