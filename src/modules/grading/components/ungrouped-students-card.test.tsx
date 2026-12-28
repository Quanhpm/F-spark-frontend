import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { GroupGradedMilestoneDto, HeadGroupDto, UngroupedStudentDto, UngroupedStudentsQuery } from "../types";
import { UngroupedStudentsCard } from "./ungrouped-students-card";

const mocks = vi.hoisted(() => ({
  add: vi.fn(),
  create: vi.fn(),
  groups: [] as HeadGroupDto[],
  milestones: [] as GroupGradedMilestoneDto[],
  queries: [] as UngroupedStudentsQuery[],
  refetchMilestones: vi.fn(),
  students: [] as UngroupedStudentDto[],
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/modules/groups", async () => ({
  ...(await vi.importActual<object>("@/modules/groups/components/contribution-share-field")),
  MAX_GROUP_MEMBERS: 6,
}));

vi.mock("../hooks", () => ({
  useAddMembersAsHead: () => ({ mutateAsync: mocks.add }),
  useCreateGroupAsHead: () => ({ mutateAsync: mocks.create }),
  useGroupGradedMilestones: (groupId: number | null) => ({
    data: groupId === null ? undefined : { data: mocks.milestones },
    isError: false,
    isFetching: false,
    isLoading: false,
    refetch: mocks.refetchMilestones,
  }),
  useHeadGroups: () => ({
    data: { pages: [{ data: { content: mocks.groups, totalElements: mocks.groups.length } }] },
    hasNextPage: false,
    isError: false,
    isLoading: false,
  }),
  useUngroupedCourseStudents: (query: UngroupedStudentsQuery) => {
    mocks.queries.push(query);
    return {
      data: { pages: [{ data: { content: mocks.students, totalElements: mocks.students.length } }] },
      hasNextPage: false,
      isError: false,
      isLoading: false,
      isSuccess: true,
    };
  },
}));

function student(studentId: number, overrides = {}): UngroupedStudentDto {
  return {
    email: `se${studentId}@fpt.edu.vn`,
    fapClass: "SE1901",
    fapLecturerCode: "AnTC4",
    fullName: `Student ${studentId}`,
    major: null,
    studentCode: `SE${studentId}`,
    studentId,
    ...overrides,
  };
}

function group(id: number, memberCount: number): HeadGroupDto {
  return {
    courseCode: "EXE101",
    groupNo: String(id),
    id,
    instructorCode: null,
    members: Array.from({ length: memberCount }, (_, index) => ({ studentId: id * 100 + index })),
    name: `Team ${id}`,
    term: "FA26",
  } as unknown as HeadGroupDto;
}

const onGroupCreated = vi.fn();
const renderCard = () => render(<UngroupedStudentsCard courseCode="EXE101" onGroupCreated={onGroupCreated} term="FA26" />);
const choose = (...ids: number[]) => ids.forEach((id) => fireEvent.click(screen.getByLabelText(`Choose Student ${id}`)));

describe("UngroupedStudentsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.queries = [];
    mocks.students = [student(1), student(2), student(3, { fapClass: null, fapLecturerCode: null })];
    mocks.groups = [group(7, 4), group(8, 5)];
    mocks.milestones = [];
    mocks.create.mockResolvedValue({ data: { groupId: 9, groupNo: "9", memberCount: 2, name: "Late Team" } });
    mocks.add.mockResolvedValue({ data: { groupId: 7, groupNo: "7", memberCount: 6, name: "Team 7" } });
  });

  it("lists the students and asks for those without a FAP class only on request", () => {
    renderCard();
    expect(screen.getAllByText("FAP class SE1901 · AnTC4")).toHaveLength(2);
    expect(screen.getByText("No FAP class")).toBeInTheDocument();
    expect(mocks.queries.at(-1)).toMatchObject({ courseCode: "EXE101", includeWithoutClass: false, term: "FA26" });
    fireEvent.click(screen.getByLabelText("Include students without a FAP class"));
    expect(mocks.queries.at(-1)).toMatchObject({ includeWithoutClass: true });
    expect(screen.getByText(/not known whether a student takes EXE101/)).toBeInTheDocument();
  });

  it("keeps the chosen students while the search shows others", () => {
    vi.useFakeTimers();
    try {
      renderCard();
      expect(screen.getByRole("button", { name: "Create group" })).toBeDisabled();
      choose(1);
      mocks.students = [student(2)];
      fireEvent.change(screen.getByLabelText("Search students without a group"), { target: { value: " student 2 " } });
      act(() => vi.advanceTimersByTime(300));
      expect(mocks.queries.at(-1)).toMatchObject({ search: "student 2" });
      choose(2);
      expect(screen.getByText("2 chosen")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Clear" }));
      expect(screen.getByText("No students chosen")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops at the largest group size", () => {
    mocks.students = [1, 2, 3, 4, 5, 6, 7].map((id) => student(id));
    renderCard();
    choose(1, 2, 3, 4, 5, 6);
    expect(screen.getByRole("button", { name: "Create group" })).toBeEnabled();
    choose(7);
    expect(screen.getByText("A group has at most 6 members.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create group" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add to a group" })).toBeDisabled();
  });

  it("creates a group with the chosen leader", async () => {
    renderCard();
    choose(1, 2);
    fireEvent.click(screen.getByRole("button", { name: "Create group" }));
    const dialog = screen.getByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Create group" });
    expect(submit).toBeDisabled();
    expect(within(dialog).getByLabelText("Group leader")).toHaveValue("1");
    fireEvent.change(within(dialog).getByLabelText(/Group name/), { target: { value: " Late Team " } });
    fireEvent.change(within(dialog).getByLabelText("Group leader"), { target: { value: "2" } });
    fireEvent.click(submit);
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith({
      courseCode: "EXE101", leaderId: 2, name: "Late Team", studentIds: [1, 2], term: "FA26",
    }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onGroupCreated).toHaveBeenCalledTimes(1);
    expect(screen.getByText("No students chosen")).toBeInTheDocument();
  });

  it("keeps the dialog and the choice when creating fails", async () => {
    mocks.create.mockRejectedValue(new ApiError("Student 2 (SE2) is already in group 7", 409));
    renderCard();
    choose(1, 2);
    fireEvent.click(screen.getByRole("button", { name: "Create group" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Group name/), { target: { value: "Late Team" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create group" }));
    expect(await screen.findByText("Student 2 (SE2) is already in group 7")).toBeInTheDocument();
    expect(onGroupCreated).not.toHaveBeenCalled();
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
  });

  it("adds to a group with room, without shares when it is not graded", async () => {
    renderCard();
    choose(1, 2);
    fireEvent.click(screen.getByRole("button", { name: "Add to a group" }));
    const dialog = screen.getByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Add to group" });
    expect(submit).toBeDisabled();
    expect(within(dialog).getByLabelText("8. Team 8")).toBeDisabled();
    expect(within(dialog).getByText("5/6 · No room")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByLabelText("7. Team 7"));
    fireEvent.click(submit);
    await waitFor(() => expect(mocks.add).toHaveBeenCalledWith({ groupId: 7, shares: [], studentIds: [1, 2] }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("needs every student's share of every grade", async () => {
    mocks.milestones = [{ groupScore: 8, maxScore: 10, milestoneId: 5, title: "Checkpoint 1" }];
    renderCard();
    choose(1, 2);
    fireEvent.click(screen.getByRole("button", { name: "Add to a group" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByLabelText("7. Team 7"));
    const submit = within(dialog).getByRole("button", { name: "Add to group" });
    fireEvent.change(within(dialog).getByLabelText("Contribution of Student 1 for Checkpoint 1, percent"), { target: { value: "50" } });
    expect(within(dialog).getByText("Student gets 4 (50%)")).toBeInTheDocument();
    expect(submit).toBeDisabled();
    const second = within(dialog).getByLabelText("Contribution of Student 2 for Checkpoint 1, percent");
    fireEvent.change(second, { target: { value: "101" } });
    expect(submit).toBeDisabled();
    fireEvent.change(second, { target: { value: "12,5" } });
    fireEvent.click(submit);
    await waitFor(() => expect(mocks.add).toHaveBeenCalledWith({
      groupId: 7,
      shares: [
        { contributionPercent: 50, milestoneId: 5, studentId: 1 },
        { contributionPercent: 12.5, milestoneId: 5, studentId: 2 },
      ],
      studentIds: [1, 2],
    }));
  });

  it("checks the grades again when adding fails", async () => {
    mocks.add.mockRejectedValue(new ApiError("Enter the contribution share", 400));
    renderCard();
    choose(1);
    fireEvent.click(screen.getByRole("button", { name: "Add to a group" }));
    fireEvent.click(screen.getByLabelText("7. Team 7"));
    fireEvent.click(screen.getByRole("button", { name: "Add to group" }));
    expect(await screen.findByText("Enter the contribution share")).toBeInTheDocument();
    expect(mocks.refetchMilestones).toHaveBeenCalledTimes(1);
  });
});
