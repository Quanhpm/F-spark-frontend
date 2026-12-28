import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  CourseGroupQuotasDto,
  HeadGroupDto,
  HeadGroupQuery,
  InstructorAssignmentPreviewDto,
  RegistrationWindowDto,
} from "../types";
import { GroupAssignmentPage } from "./group-assignment-page";

const mocks = vi.hoisted(() => ({
  assign: vi.fn(),
  courses: ["EXE101"] as string[],
  fetchNextPage: vi.fn(),
  groupQueries: [] as HeadGroupQuery[],
  groups: [] as HeadGroupDto[],
  gradedMilestones: [] as unknown[],
  hasNextPage: false,
  nextPageError: null as Error | null,
  observerCallbacks: [] as Array<(entries: Array<{ isIntersecting: boolean }>) => void>,
  preview: null as InstructorAssignmentPreviewDto | null,
  quotas: null as CourseGroupQuotasDto | null,
  removeMember: vi.fn(),
  save: vi.fn(),
  saveWindow: vi.fn(),
  unassign: vi.fn(),
  ungrouped: 0,
  window: null as RegistrationWindowDto | null,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/modules/feedback", () => ({
  useAvailableAcademicTerms: () => ({ data: { data: [{ code: "FA26" }] }, isLoading: false }),
}));

vi.mock("./ungrouped-students-card", () => ({
  UngroupedStudentsCard: ({ onGroupCreated }: { onGroupCreated: () => void }) => (
    <button onClick={onGroupCreated} type="button">Group was created</button>
  ),
}));

vi.mock("../hooks", () => ({
  useAssignInstructorAsHead: () => ({ isPending: false, mutateAsync: mocks.assign }),
  useGroupInstructorPreview: (_groupId: number, instructorId: number | null) => ({
    data: instructorId === null ? undefined : { data: mocks.preview },
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useGroupGradedMilestones: () => ({ data: { data: mocks.gradedMilestones } }),
  useGroupQuotas: () => ({ data: { data: mocks.quotas }, isLoading: false }),
  useHeadGroups: (query: HeadGroupQuery) => {
    mocks.groupQueries.push(query);
    return {
      data: { pages: [{ data: { content: mocks.groups, totalElements: mocks.hasNextPage ? 41 : mocks.groups.length } }] },
      error: mocks.nextPageError,
      fetchNextPage: mocks.fetchNextPage,
      hasNextPage: mocks.hasNextPage,
      isError: mocks.nextPageError !== null,
      isFetchNextPageError: mocks.nextPageError !== null,
      isFetchingNextPage: false,
      isLoading: false,
      isPlaceholderData: false,
    };
  },
  useHeadedCourses: () => ({ data: { data: mocks.courses }, isLoading: false }),
  useRegistrationWindow: () => ({ data: { data: mocks.window }, isError: false }),
  useRemoveMemberAsHead: () => ({ mutateAsync: mocks.removeMember }),
  useSaveGroupQuotas: () => ({ isPending: false, mutateAsync: mocks.save }),
  useSaveRegistrationWindow: () => ({ isPending: false, mutateAsync: mocks.saveWindow }),
  useUngroupedCourseStudents: () => ({ data: { pages: [{ data: { content: [], totalElements: mocks.ungrouped } }] } }),
  useUnassignInstructorAsHead: () => ({ isPending: false, mutateAsync: mocks.unassign }),
}));

function load(instructorId: number, code: string, overrides = {}) {
  return {
    active: true,
    currentGroups: 0,
    fapClasses: [] as string[],
    fullName: `Name ${code}`,
    instructorCode: code,
    instructorId,
    maxGroups: null as number | null,
    registeredGroups: 0,
    suggestedGroups: 0 as number | null,
    ...overrides,
  };
}

function member(studentId: number, overrides = {}) {
  return {
    email: null,
    fapClass: null,
    fapLecturerCode: null,
    fapLecturerId: null,
    fapLecturerName: null,
    fullName: `Student ${studentId}`,
    major: null,
    role: "MEMBER" as const,
    studentCode: `SE${studentId}`,
    studentId,
    ...overrides,
  };
}

const openTab = (name: RegExp) => fireEvent.click(screen.getByRole("tab", { name }));
const lastQuery = () => mocks.groupQueries[mocks.groupQueries.length - 1];

describe("GroupAssignmentPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    mocks.assign.mockResolvedValue({});
    mocks.save.mockResolvedValue({});
    mocks.saveWindow.mockResolvedValue({});
    mocks.window = { closesAt: null, courseCode: "EXE101", open: false, term: "FA26" };
    mocks.unassign.mockResolvedValue({});
    mocks.courses = ["EXE101"];
    mocks.groupQueries = [];
    mocks.gradedMilestones = [];
    mocks.ungrouped = 0;
    mocks.removeMember.mockResolvedValue({});
    mocks.hasNextPage = false;
    mocks.nextPageError = null;
    mocks.observerCallbacks = [];
    mocks.fetchNextPage.mockReset();
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
        mocks.observerCallbacks.push(callback);
      }
      disconnect() {}
      observe() {}
    });
    mocks.preview = { currentGroups: 1, instructorId: 1, keptWork: [], maxGroups: 23, movedWork: [], overQuota: false };
    mocks.quotas = {
      courseCode: "EXE101",
      instructors: [
        load(1, "ThanhNTL2", { currentGroups: 22, fapClasses: ["SE1905", "SE1906"], suggestedGroups: 23 }),
        load(2, "AnTC4", { currentGroups: 16, fapClasses: ["GD1901"], suggestedGroups: 14 }),
        load(3, "HoangPG"),
      ],
      limited: false,
      term: "FA26",
      totalClasses: 20,
      totalGroups: 40,
      unassignedGroups: 2,
      unmatchedClasses: ["SE1999"],
    };
    mocks.groups = [
      {
        courseCode: "EXE101",
        groupNo: "7",
        id: 70,
        ideaDescription: null,
        instructorCode: null,
        instructorId: null,
        instructorName: null,
        members: [
          member(1, { fapClass: "GD1901", fapLecturerCode: "AnTC4", fapLecturerId: 2, fapLecturerName: "Name AnTC4" }),
          member(2, { fapClass: "GD1901", fapLecturerCode: "AnTC4", fapLecturerId: 2 }),
          member(3, { fapClass: "SE1999", fapLecturerCode: "Ghost" }),
          member(4),
        ],
        mentorNames: [],
        name: "Open Team",
        overQuota: false,
        projectName: null,
        registeredInstructorCode: null,
        registeredInstructorId: null,
        registeredInstructorName: null,
        researchDomain: null,
        term: "FA26",
      },
    ];
  });

  it("shows one section at a time and keeps unsaved quotas when changing tabs", () => {
    mocks.ungrouped = 3;
    render(<GroupAssignmentPage />);
    expect(screen.getByRole("tab", { name: "Groups" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Students without a group.*3/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save quotas" })).not.toBeInTheDocument();

    openTab(/Quotas/);
    expect(screen.queryByRole("button", { name: "Assign Open Team" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Quota of AnTC4"), { target: { value: "17" } });
    openTab(/^Groups$/);
    expect(screen.getByRole("button", { name: "Assign Open Team" })).toBeInTheDocument();
    openTab(/Quotas/);
    expect(screen.getByLabelText("Quota of AnTC4")).toHaveValue("17");
  });

  it("is only for the head of a subject", () => {
    mocks.courses = [];
    render(<GroupAssignmentPage />);
    expect(screen.getByText("You are not the head of a subject")).toBeInTheDocument();
  });

  it("fills in the suggested quotas and saves the edited ones", async () => {
    render(<GroupAssignmentPage />);
    openTab(/Quotas/);
    expect(screen.getByText(/No instructor matches the lecturer of SE1999/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save quotas" })).toBeDisabled();
    // Nothing to do with the course yet.
    expect(screen.queryByLabelText("Quota of HoangPG")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Use suggested quotas" }));
    expect(screen.getByLabelText("Quota of ThanhNTL2")).toHaveValue("23");
    expect(screen.getByText("These quotas leave 3 of the 40 groups without room.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Quota of AnTC4"), { target: { value: "x" } });
    expect(screen.getByRole("button", { name: "Save quotas" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Quota of AnTC4"), { target: { value: "17" } });
    fireEvent.click(screen.getByRole("button", { name: "Save quotas" }));

    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({
      courseCode: "EXE101",
      quotas: [
        { instructorId: 1, maxGroups: 23 },
        { instructorId: 2, maxGroups: 17 },
        { instructorId: 3, maxGroups: 0 },
      ],
      term: "FA26",
    }));
  });

  it("saves no quota for instructors left empty, who then have no limit", async () => {
    render(<GroupAssignmentPage />);
    openTab(/Quotas/);
    fireEvent.change(screen.getByLabelText("Quota of ThanhNTL2"), { target: { value: "23" } });
    expect(screen.queryByText(/groups without room/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Quota of AnTC4")).toHaveAttribute("placeholder", "No limit");
    fireEvent.click(screen.getByRole("button", { name: "Save quotas" }));

    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({
      courseCode: "EXE101",
      quotas: [{ instructorId: 1, maxGroups: 23 }],
      term: "FA26",
    }));
  });

  it("marks instructors over their quota and lists their groups", () => {
    mocks.quotas = { ...mocks.quotas!, limited: true };
    mocks.quotas.instructors[1].maxGroups = 14;
    render(<GroupAssignmentPage />);
    openTab(/Quotas/);

    expect(screen.getByText("2 over quota")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show the 16 groups of AnTC4" }));
    expect(lastQuery()).toMatchObject({ filter: "ALL", instructorId: 2 });
    fireEvent.click(screen.getByRole("button", { name: "Stop showing only groups of AnTC4" }));
    expect(lastQuery().instructorId).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "No instructor (2)" }));
    expect(lastQuery()).toMatchObject({ filter: "UNASSIGNED" });
  });

  it("shows every member's FAP lecturer and offers those lecturers first", async () => {
    render(<GroupAssignmentPage />);
    expect(screen.getByTitle("AnTC4: 2, Ghost: 1, Unknown: 1")).toHaveTextContent("AnTC42 of 4 students · +2 others");

    fireEvent.click(screen.getByRole("button", { name: "Assign Open Team" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByText("FAP class GD1901")).toHaveLength(2);
    expect(within(dialog).getByText("No matching instructor")).toBeInTheDocument();
    expect(within(dialog).getByText("No FAP class")).toBeInTheDocument();
    const lecturerOptions = within(dialog).getByRole("group", { name: "FAP lecturers of the members" });
    expect(within(lecturerOptions).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "AnTC4 · Name AnTC4 (16 groups)",
    ]);

    expect(within(dialog).getByRole("button", { name: "Assign group" })).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Assign to"), { target: { value: "2" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Assign group" }));
    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith({ allowOverQuota: false, groupId: 70, instructorId: 2 }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("asks to confirm going over the quota and tells which grades move", async () => {
    mocks.groups[0] = {
      ...mocks.groups[0],
      instructorCode: "ThanhNTL2",
      instructorId: 1,
      instructorName: "Name ThanhNTL2",
    };
    mocks.preview = {
      currentGroups: 14,
      instructorId: 2,
      keptWork: [{ graded: true, reason: "NO_MATCHING_MILESTONE", title: "Pitch" }],
      maxGroups: 14,
      movedWork: [{ graded: true, reason: null, title: "Checkpoint 1" }],
      overQuota: true,
    };
    render(<GroupAssignmentPage />);

    fireEvent.click(screen.getByRole("button", { name: "Reassign Open Team" }));
    fireEvent.change(screen.getByLabelText("Reassign to"), { target: { value: "2" } });
    expect(screen.getByText("Checkpoint 1 (graded)")).toBeInTheDocument();
    expect(
      screen.getByText("Pitch (graded): the new instructor has no milestone with this title"),
    ).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "Reassign group" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(submit);
    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith({ allowOverQuota: true, groupId: 70, instructorId: 2 }),
    );
  });

  it("takes a group back after confirmation", async () => {
    mocks.groups[0] = { ...mocks.groups[0], instructorCode: "ThanhNTL2", instructorId: 1 };
    render(<GroupAssignmentPage />);

    fireEvent.click(screen.getByRole("button", { name: "Reassign Open Team" }));
    fireEvent.click(screen.getByRole("button", { name: "Take back" }));
    expect(mocks.unassign).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Take back" }));
    await waitFor(() => expect(mocks.unassign).toHaveBeenCalledWith(70));
  });

  it("removes a member after confirmation, until the group is graded", async () => {
    const { unmount } = render(<GroupAssignmentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Assign Open Team" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove Student 2" }));
    expect(mocks.removeMember).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(mocks.removeMember).toHaveBeenCalledWith({ groupId: 70, studentId: 2 }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    unmount();

    mocks.gradedMilestones = [{ groupScore: 8, maxScore: 10, milestoneId: 5, title: "Checkpoint 1" }];
    render(<GroupAssignmentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Assign Open Team" }));
    expect(screen.queryByRole("button", { name: "Remove Student 2" })).not.toBeInTheDocument();
    expect(screen.getByText(/its members can no longer be removed/)).toBeInTheDocument();
  });

  it("shows groups without an instructor after one was created", () => {
    render(<GroupAssignmentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Not registered" }));
    openTab(/Students without a group/);
    expect(screen.queryByRole("button", { name: "Assign Open Team" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Group was created" }));
    expect(screen.getByRole("tab", { name: "Groups" })).toHaveAttribute("aria-selected", "true");
    expect(lastQuery()).toMatchObject({ filter: "UNASSIGNED" });
  });

  it("opens registration with a Vietnam-time deadline and closes it", async () => {
    const { unmount } = render(<GroupAssignmentPage />);
    openTab(/Quotas/);
    fireEvent.change(screen.getByLabelText("Deadline (optional)"), { target: { value: "2020-01-01T08:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Open registration" }));
    expect(screen.getByText("Choose a deadline in the future.")).toBeInTheDocument();
    expect(mocks.saveWindow).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Deadline (optional)"), { target: { value: "2099-01-01T06:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Open registration" }));
    await waitFor(() => expect(mocks.saveWindow).toHaveBeenCalledWith({
      closesAt: "2098-12-31T23:30:00.000Z",
      courseCode: "EXE101",
      open: true,
      term: "FA26",
    }));
    unmount();

    mocks.window = { ...mocks.window!, closesAt: "2098-12-31T23:30:00Z", open: true };
    render(<GroupAssignmentPage />);
    openTab(/Quotas/);
    expect(screen.getByLabelText("Deadline (optional)")).toHaveValue("2099-01-01T06:30");
    expect(screen.getByText(/Open until 1 Jan 2099, 06:30/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save deadline" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Close registration" }));
    await waitFor(() => expect(mocks.saveWindow).toHaveBeenLastCalledWith(
      expect.objectContaining({ closesAt: null, open: false }),
    ));
  });

  it("shows whom groups registered and offers that instructor first", () => {
    mocks.quotas!.instructors[2].registeredGroups = 1;
    mocks.groups[0] = {
      ...mocks.groups[0],
      registeredInstructorCode: "HoangPG",
      registeredInstructorId: 3,
      registeredInstructorName: "Name HoangPG",
    };
    render(<GroupAssignmentPage />);
    openTab(/Quotas/);

    fireEvent.click(screen.getByRole("button", { name: "Show the 1 groups that registered HoangPG" }));
    expect(lastQuery()).toMatchObject({ filter: "ALL", registeredInstructorId: 3 });
    expect(lastQuery().instructorId).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Not their preferred instructor" }));
    expect(lastQuery()).toMatchObject({ filter: "NOT_PREFERRED" });
    expect(lastQuery().registeredInstructorId).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Not registered" }));
    expect(lastQuery().filter).toBe("NOT_REGISTERED");

    fireEvent.click(screen.getByRole("button", { name: "Assign Open Team" }));
    const options = within(screen.getByLabelText("Assign to")).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual([
      "Choose an instructor",
      "HoangPG · Name HoangPG (0 groups)",
      "AnTC4 · Name AnTC4 (16 groups)",
      "ThanhNTL2 · Name ThanhNTL2 (22 groups)",
    ]);
  });

  it("loads more groups when the end of the list comes into view", () => {
    mocks.hasNextPage = true;
    render(<GroupAssignmentPage />);
    expect(screen.getByText("41 groups")).toBeInTheDocument();
    expect(mocks.fetchNextPage).not.toHaveBeenCalled();
    mocks.observerCallbacks.at(-1)!([{ isIntersecting: true }]);
    expect(mocks.fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it("stops at the end of the list", () => {
    render(<GroupAssignmentPage />);
    expect(screen.getByText("1 group")).toBeInTheDocument();
    expect(mocks.observerCallbacks).toHaveLength(0);
  });

  it("keeps the loaded groups and offers a retry when loading more fails", () => {
    mocks.hasNextPage = true;
    mocks.nextPageError = new Error("offline");
    render(<GroupAssignmentPage />);
    expect(screen.getByRole("button", { name: "Assign Open Team" })).toBeInTheDocument();
    expect(mocks.observerCallbacks).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(mocks.fetchNextPage).toHaveBeenCalledTimes(1);
  });
});
