import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GradingProgressDto, GradingProgressGroup, GradingProgressMilestone } from "../types";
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
    groups: [],
    instructors: [],
    readyToGrade: 0,
    standard: true,
    title,
    totalGroups: 0,
    ...changes,
  };
}

function group(groupNo: string, instructorId: number, status: GradingProgressGroup["status"]): GradingProgressGroup {
  return {
    groupId: Number(groupNo),
    groupName: `Group ${groupNo}`,
    groupNo,
    instructorId,
    instructorName: instructorId === 1 ? "Anh Instructor" : "Binh Instructor",
    status,
  };
}

const ANH = { gradedGroups: 1, instructorCode: "GP1", instructorId: 1, instructorName: "Anh Instructor", totalGroups: 3 };
const BINH = { gradedGroups: 0, instructorCode: "GP2", instructorId: 2, instructorName: "Binh Instructor", totalGroups: 1 };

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
            groups: [
              group("98", 1, "CONTRIBUTIONS_MISSING"),
              group("901", 1, "GRADED"),
              group("902", 1, "CHANGES_REQUESTED"),
              group("903", 2, "CONTRIBUTIONS_MISSING"),
            ],
            instructors: [ANH, BINH],
            totalGroups: 4,
          }),
          milestone("Checkpoint 2", {
            gradedGroups: 3,
            groups: [group("98", 1, "GRADED"), group("901", 1, "GRADED"), group("902", 1, "GRADED")],
            instructors: [{ ...ANH, gradedGroups: 3 }],
            totalGroups: 3,
          }),
          milestone("Checkpoint 3"),
          milestone("Checkpoint 4", { finalMilestone: true }),
          milestone("MVP demo", {
            contributionsMissing: 1,
            groups: [group("903", 2, "CONTRIBUTIONS_MISSING")],
            instructors: [BINH],
            standard: false,
            totalGroups: 1,
          }),
        ],
        totalGroups: 5,
      },
    ],
    term: "FA27",
  };
}

const button = (name: RegExp) => screen.getByRole("button", { name });

function groupRows() {
  const table = screen.getByRole("columnheader", { name: "Status" }).closest("table")!;
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);
}

describe("GradingProgressCard", () => {
  beforeEach(() => {
    mocks.progress = progress();
  });

  it("sums up every standard milestone with only the reasons that apply", () => {
    render(<GradingProgressCard term="FA27" />);

    expect(screen.getByText("5 active groups")).toBeInTheDocument();
    expect(screen.getByText(/1 group has no grading instructor/)).toBeInTheDocument();
    const checkpoint1 = button(/^EXE101 Checkpoint 1:/);
    expect(checkpoint1).toHaveAccessibleName("EXE101 Checkpoint 1: 1 of 4 groups graded");
    expect(within(checkpoint1).getByText("1/4")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("3 not graded")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("1 changes requested")).toBeInTheDocument();
    expect(within(checkpoint1).getByText("2 contributions missing")).toBeInTheDocument();
    expect(within(checkpoint1).queryByText(/ready to grade/)).not.toBeInTheDocument();

    expect(within(button(/^EXE101 Checkpoint 2:/)).getByText("All graded")).toBeInTheDocument();
    expect(within(button(/^EXE101 Checkpoint 3:/)).getByText("No groups yet")).toBeInTheDocument();
    expect(within(button(/^EXE101 Checkpoint 4:/)).getByText("Final")).toBeInTheDocument();
    expect(within(checkpoint1).queryByText("Final")).not.toBeInTheDocument();
  });

  it("lists instructors with what is left, and shows the chosen instructor's groups with their status", () => {
    render(<GradingProgressCard term="FA27" />);
    expect(screen.queryByText("Group 902")).not.toBeInTheDocument();

    fireEvent.click(button(/^EXE101 Checkpoint 1:/));
    const anh = button(/^Anh Instructor:/);
    expect(anh).toHaveAccessibleName("Anh Instructor: 2 of 3 groups not graded");
    expect(within(anh).getByText("2 left")).toBeInTheDocument();
    expect(within(anh).getByText("1/3 graded")).toBeInTheDocument();
    expect(within(button(/^Binh Instructor:/)).getByText("1 left")).toBeInTheDocument();

    // The first instructor with work left opens first; groups still to grade come before graded ones.
    expect(anh).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Anh Instructor's groups (3)")).toBeInTheDocument();
    expect(groupRows()).toEqual([
      "902Group 902Changes requested",
      "98Group 98Contributions missing",
      "901Group 901Graded",
    ]);

    fireEvent.click(button(/^Binh Instructor:/));
    expect(screen.getByText("Binh Instructor's groups (1)")).toBeInTheDocument();
    expect(groupRows()).toEqual(["903Group 903Contributions missing"]);
  });

  it("shows an instructor who graded everything as done", () => {
    render(<GradingProgressCard term="FA27" />);
    fireEvent.click(button(/^EXE101 Checkpoint 2:/));
    expect(within(button(/^Anh Instructor:/)).getByText("Done")).toBeInTheDocument();
    expect(groupRows()).toEqual(["98Group 98Graded", "901Group 901Graded", "902Group 902Graded"]);

    fireEvent.click(button(/^EXE101 Checkpoint 2:/));
    expect(screen.queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();
  });

  it("keeps milestones named differently out of the way until asked for", () => {
    render(<GradingProgressCard term="FA27" />);
    expect(screen.queryByRole("button", { name: /^EXE101 MVP demo:/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Other milestones (1)" }));
    fireEvent.click(button(/^EXE101 MVP demo:/));
    expect(screen.getByText("MVP demo · instructors")).toBeInTheDocument();
    expect(groupRows()).toEqual(["903Group 903Contributions missing"]);

    fireEvent.click(screen.getByRole("button", { name: "Other milestones (1)" }));
    expect(screen.queryByRole("button", { name: /^EXE101 MVP demo:/ })).not.toBeInTheDocument();
    expect(screen.queryByText("MVP demo · instructors")).not.toBeInTheDocument();
  });

  it("explains an empty term", () => {
    mocks.progress = { courses: [], term: "FA27" };
    render(<GradingProgressCard term="FA27" />);
    expect(screen.getByText("No active groups in FA27.")).toBeInTheDocument();
  });
});
