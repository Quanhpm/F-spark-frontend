import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { InstructorGroupBoardItemDto } from "../../types/instructor-groups.types";
import { InstructorGroupsPage } from "./instructor-groups-page";

function makeGroup(
  overrides: Partial<InstructorGroupBoardItemDto> & { id: number; name: string },
): InstructorGroupBoardItemDto {
  return {
    assignmentState: "AVAILABLE",
    courseCode: "EXE101",
    groupNo: String(overrides.id),
    ideaDescription: null,
    instructorCode: null,
    instructorId: null,
    instructorName: null,
    isLock: false,
    memberCount: 2,
    members: [
      {
        className: "SE1801",
        email: "leader@fpt.edu.vn",
        fullName: `Leader ${overrides.id}`,
        major: "SE",
        role: "LEADER",
        studentCode: `SE${overrides.id}01`,
        studentId: overrides.id * 10,
      },
      {
        className: null,
        email: null,
        fullName: `Member ${overrides.id}`,
        major: null,
        role: "MEMBER",
        studentCode: `SE${overrides.id}02`,
        studentId: overrides.id * 10 + 1,
      },
    ],
    mentorCode: null,
    mentorId: null,
    mentorName: null,
    projectName: `Project ${overrides.id}`,
    registeredInstructorCode: null,
    registeredInstructorName: null,
    registeredMe: false,
    researchDomain: null,
    term: "FA26",
    ...overrides,
  };
}

const mocks = vi.hoisted(() => ({
  boardQueries: [] as Array<Record<string, unknown>>,
  claim: vi.fn(),
  compactLayout: false,
  fetchNextPage: vi.fn(),
  groups: [] as InstructorGroupBoardItemDto[],
  hasNextPage: false,
  maxGroups: null as number | null,
  observerCallbacks: [] as Array<(entries: Array<{ isIntersecting: boolean }>) => void>,
  refetch: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/modules/feedback", () => ({
  useAvailableAcademicTerms: () => ({
    data: { data: [{ code: "FA26", id: 1 }] },
    isError: false,
    isLoading: false,
  }),
}));

vi.mock("@/modules/features", () => ({
  useFeatureEnabled: () => ({ enabled: false }),
}));

vi.mock("@/modules/mentoring", () => ({
  GroupAttendanceSummary: () => null,
  MeetingConfirmationStatus: () => null,
  getMeetingDisplayStatus: () => "",
  useGroupMeetings: () => ({ data: { data: [] }, isError: false, isLoading: false }),
}));

vi.mock("../move-request-inbox", () => ({ MoveRequestInbox: () => <p>Move requests</p> }));

vi.mock("../../hooks", () => ({
  useClaimInstructorGroup: () => ({ isPending: false, mutateAsync: mocks.claim }),
  useInstructorGroupBoard: (query: Record<string, unknown>) => {
    mocks.boardQueries.push(query);
    return {
      data: {
        pages: [
          {
            data: {
              courses: [
                { availableGroups: 1, courseCode: "EXE101", maxGroups: mocks.maxGroups, myGroups: 1, otherGroups: 1, registeredGroups: 0, totalGroups: 3 },
                { availableGroups: 0, courseCode: "EXE201", maxGroups: null, myGroups: 0, otherGroups: 0, registeredGroups: 0, totalGroups: 0 },
              ],
              groups: {
                content: mocks.groups,
                hasNext: mocks.hasNextPage,
                page: 0,
                totalElements: mocks.groups.length,
              },
              summary: { availableGroups: 7, myGroups: 2, otherGroups: 3, registeredGroups: 4, totalGroups: 12 },
            },
          },
        ],
      },
      error: null,
      fetchNextPage: mocks.fetchNextPage,
      hasNextPage: mocks.hasNextPage,
      isError: false,
      isFetchNextPageError: false,
      isFetching: false,
      isFetchingNextPage: false,
      isPending: false,
      refetch: mocks.refetch,
    };
  },
  useRecruitmentRoles: () => ({ data: { data: [] }, isError: false }),
}));

function installBrowserStubs() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      addEventListener: vi.fn(),
      matches: mocks.compactLayout,
      media: "(max-width: 1080px)",
      removeEventListener: vi.fn(),
    })),
  });
  class FakeIntersectionObserver {
    constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
      mocks.observerCallbacks.push(callback);
    }
    disconnect() {}
    observe() {}
  }
  Object.defineProperty(window, "IntersectionObserver", {
    configurable: true,
    value: FakeIntersectionObserver,
  });
  HTMLElement.prototype.scrollTo = vi.fn();
}

const lastQuery = () => mocks.boardQueries.at(-1);

describe("InstructorGroupsPage", () => {
  beforeEach(() => {
    mocks.maxGroups = null;
    mocks.boardQueries.length = 0;
    mocks.observerCallbacks.length = 0;
    mocks.claim.mockReset();
    mocks.fetchNextPage.mockReset();
    mocks.refetch.mockReset();
    mocks.compactLayout = false;
    mocks.hasNextPage = false;
    mocks.groups = [
      makeGroup({ id: 1, name: "Open Team" }),
      makeGroup({
        assignmentState: "MINE",
        id: 2,
        instructorCode: "THANHNTL2",
        instructorName: "Thanh",
        name: "My Team",
      }),
      makeGroup({
        assignmentState: "OTHER",
        id: 3,
        instructorCode: "ANTC4",
        instructorName: "An",
        isLock: true,
        name: "Other Team",
      }),
    ];
    installBrowserStubs();
  });

  it("asks for available groups by default and can switch to all groups or a course", () => {
    render(<InstructorGroupsPage />);

    expect(lastQuery()).toMatchObject({ assignment: "AVAILABLE", term: "FA26" });
    expect(screen.getByRole("button", { name: "Available (7)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "All groups (12)" }));
    expect(lastQuery()).toMatchObject({ assignment: "ALL" });

    fireEvent.click(screen.getByRole("button", { name: "EXE201 (0)" }));
    expect(lastQuery()).toMatchObject({ assignment: "ALL", courseCode: "EXE201" });

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(lastQuery()).toMatchObject({ assignment: "AVAILABLE", courseCode: undefined });
  });

  it("searches after the user stops typing", async () => {
    render(<InstructorGroupsPage />);

    fireEvent.change(screen.getByRole("textbox", { name: "Search groups or students" }), {
      target: { value: "  SE1801 " },
    });

    await waitFor(() => expect(lastQuery()).toMatchObject({ search: "SE1801" }));
  });

  it("shows compact rows with their assignment and the first group in the side panel", () => {
    render(<InstructorGroupsPage />);

    const openRow = screen.getByRole("button", { name: "Open Team, group 1" });
    expect(within(openRow).getByText("Available")).toBeInTheDocument();
    expect(openRow).toHaveAttribute("aria-pressed", "true");
    expect(
      within(screen.getByRole("button", { name: "My Team, group 2" })).getByText("My group"),
    ).toBeInTheDocument();
    const otherRow = screen.getByRole("button", { name: "Other Team, group 3" });
    expect(within(otherRow).getByText("Assigned")).toBeInTheDocument();
    expect(within(otherRow).getByText("Locked")).toBeInTheDocument();

    expect(screen.getByRole("heading", { level: 2, name: "Open Team" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Members (2)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Claim this group" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "My Team, group 2" }));
    expect(screen.getByRole("heading", { level: 2, name: "My Team" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View meeting reports" })).toBeInTheDocument();
  });

  it("loads the next page when the end of the list comes into view", () => {
    mocks.hasNextPage = true;
    render(<InstructorGroupsPage />);

    mocks.observerCallbacks.at(-1)?.([{ isIntersecting: true }]);
    expect(mocks.fetchNextPage).toHaveBeenCalled();
    expect(screen.queryByText("You have reached the end of the list.")).not.toBeInTheDocument();
  });

  it("says when the whole list has loaded", () => {
    render(<InstructorGroupsPage />);

    expect(screen.getByText("You have reached the end of the list.")).toBeInTheDocument();
    expect(screen.getByText("3 available groups")).toBeInTheDocument();
  });

  it("claims a group after confirmation", async () => {
    mocks.claim.mockResolvedValue({});
    render(<InstructorGroupsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Claim this group" }));
    fireEvent.click(screen.getByRole("button", { name: "Claim group" }));

    await waitFor(() => expect(mocks.claim).toHaveBeenCalledWith({ confirmRegistration: false, groupId: 1 }));
  });

  it("warns before claiming a group that registered another instructor", async () => {
    mocks.claim.mockResolvedValue({});
    mocks.groups = [
      makeGroup({ id: 1, name: "Open Team", registeredInstructorCode: "ANTC4", registeredInstructorName: "An" }),
      makeGroup({ id: 4, name: "Fan Team", registeredInstructorCode: "ME1", registeredInstructorName: "Me", registeredMe: true }),
    ];
    render(<InstructorGroupsPage />);

    expect(screen.getByText("Registered you")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Claim this group" }));
    expect(screen.getByText(/This group registered An \(ANTC4\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Claim group" }));
    await waitFor(() => expect(mocks.claim).toHaveBeenCalledWith({ confirmRegistration: true, groupId: 1 }));

    fireEvent.click(screen.getByRole("button", { name: "Registered me (4)" }));
    expect(lastQuery()).toMatchObject({ assignment: "REGISTERED_ME" });
  });

  it("shows the quota and stops claims once it is reached", () => {
    mocks.maxGroups = 2;
    const { unmount } = render(<InstructorGroupsPage />);
    expect(screen.getByText("EXE101 1/2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Claim this group" })).toBeInTheDocument();
    unmount();

    mocks.maxGroups = 1;
    render(<InstructorGroupsPage />);
    expect(screen.getByText("EXE101 1/1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Claim this group" })).not.toBeInTheDocument();
    expect(screen.getByText(/You have reached your quota of EXE101 groups/)).toBeInTheDocument();
  });

  it("explains why the server refused a claim", async () => {
    mocks.claim.mockRejectedValue(new ApiError("Group has already been claimed by another instructor", 409));
    mocks.refetch.mockResolvedValue({});
    render(<InstructorGroupsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Claim this group" }));
    fireEvent.click(screen.getByRole("button", { name: "Claim group" }));

    expect(
      await screen.findByText(
        "Group has already been claimed by another instructor. The board has been refreshed.",
      ),
    ).toBeInTheDocument();
    expect(mocks.refetch).toHaveBeenCalled();
  });

  it("opens a group in a dialog on narrow screens", () => {
    mocks.compactLayout = true;
    installBrowserStubs();
    render(<InstructorGroupsPage />);

    expect(screen.queryByRole("heading", { level: 2, name: "Open Team" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("heading", { name: "Filters" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show results" }));

    fireEvent.click(screen.getByRole("button", { name: "Open Team, group 1" }));
    expect(screen.getByRole("heading", { level: 2, name: "Open Team" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Claim this group" })).toBeInTheDocument();
  });
});
