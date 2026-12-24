import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StudentGroupsPage } from "./student-groups-page";

const mocks = vi.hoisted(() => ({
  cancelJoinRequest: vi.fn(),
  compactLayout: false,
  discoverQueries: [] as Array<Record<string, unknown>>,
  lockedCourses: [] as Array<{ courseCode: string; currentGroupId: null; term: string }>,
  pendingRequest: {
    courseCode: "EXE101",
    createdAt: "2026-10-20T01:00:00Z",
    groupId: 42,
    groupName: "Spark Team",
    groupNo: "20",
    id: 17,
    message: null,
    respondedAt: null,
    respondedByCode: null,
    respondedById: null,
    respondedByName: null,
    status: "PENDING" as const,
    studentCode: "SE001",
    studentId: 7,
    studentName: "Student One",
    term: "FA26",
    updatedAt: "2026-10-20T01:00:00Z",
  },
}));

vi.mock("@/modules/auth", () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ session: { user: { email: "student@example.com" } } }),
}));

vi.mock("../../hooks", () => ({
  useAcceptInvitation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useCancelJoinRequest: () => ({
    isPending: false,
    mutateAsync: mocks.cancelJoinRequest,
  }),
  useCreateGroup: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useCreateJoinRequest: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useDeclineInvitation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useDiscoverGroups: (query: Record<string, unknown>) => {
    mocks.discoverQueries.push(query);
    return {
    data: {
      pages: [
        {
          data: {
            content: [{ id: 42, name: "Spark Team" }],
            totalElements: 1,
          },
        },
      ],
    },
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isError: false,
    isFetchNextPageError: false,
    isFetchingNextPage: false,
    isPending: false,
    };
  },
  useGroup: () => ({ data: undefined, isError: false, isLoading: false }),
  useMyGroups: () => ({ data: { data: [] }, isLoading: false }),
  useMyInvitations: () => ({ data: { data: [] }, isLoading: false }),
  useMyJoinRequests: () => ({ data: { data: [mocks.pendingRequest] } }),
  useMyMoveRequests: () => ({ data: { data: { lockedCourses: mocks.lockedCourses, requests: [] } } }),
  useRecruitmentRoles: () => ({ data: { data: [] }, isError: false }),
}));

vi.mock("../../stores", () => ({
  resolveActiveGroup: () => null,
  useActiveGroupStore: (selector: (state: unknown) => unknown) =>
    selector({ activeGroupId: null, setActiveGroupId: vi.fn() }),
}));

vi.mock("./active-group-workspace", () => ({
  ActiveGroupWorkspace: () => null,
}));

vi.mock("./discover-group-card", () => ({
  DiscoverGroupCard: ({
    group,
    onClick,
    requested,
  }: {
    group: { id: number; name: string };
    onClick: (groupId: number) => void;
    requested?: boolean;
  }) => (
    <button onClick={() => onClick(group.id)}>
      Open {group.name}
      {requested ? " (requested)" : ""}
    </button>
  ),
}));

vi.mock("./discover-group-detail", () => ({
  DiscoverGroupDetail: ({
    onCancelRequest,
  }: {
    onCancelRequest?: (request: typeof mocks.pendingRequest) => Promise<unknown>;
  }) =>
    onCancelRequest ? (
      <button onClick={() => void onCancelRequest(mocks.pendingRequest)}>
        Cancel request in detail
      </button>
    ) : null,
}));

vi.mock("./group-detail-modal", () => ({
  GroupDetailModal: ({
    onCancelRequest,
  }: {
    onCancelRequest?: (request: typeof mocks.pendingRequest) => Promise<unknown>;
  }) =>
    onCancelRequest ? (
      <button onClick={() => void onCancelRequest(mocks.pendingRequest)}>
        Cancel request in modal
      </button>
    ) : null,
}));

vi.mock("./group-form-modal", () => ({ GroupFormModal: () => null }));
vi.mock("./my-move-requests", () => ({ MyMoveRequests: () => <p>Move requests</p> }));
vi.mock("./invitation-list", () => ({ InvitationList: () => null }));
vi.mock("./join-request-section", () => ({ MyJoinRequestsSection: () => null }));

function installMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      addEventListener: vi.fn(),
      matches: mocks.compactLayout,
      media: "(max-width: 1080px)",
      removeEventListener: vi.fn(),
    })),
  });
}

async function confirmCancellation(entryPoint: "detail" | "modal") {
  render(<StudentGroupsPage initialSection="discover" />);
  fireEvent.click(
    screen.getByRole("button", { name: "Open Spark Team (requested)" }),
  );
  fireEvent.click(
    screen.getByRole("button", {
      name:
        entryPoint === "detail"
          ? "Cancel request in detail"
          : "Cancel request in modal",
    }),
  );

  expect(mocks.cancelJoinRequest).not.toHaveBeenCalled();
  expect(
    screen.getByRole("heading", { name: "Cancel join request?" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));

  await waitFor(() =>
    expect(mocks.cancelJoinRequest).toHaveBeenCalledWith({
      groupId: 42,
      requestId: 17,
    }),
  );
}

describe("StudentGroupsPage join-request cancellation", () => {
  beforeEach(() => {
    mocks.cancelJoinRequest.mockReset();
    mocks.cancelJoinRequest.mockResolvedValue(undefined);
    mocks.compactLayout = false;
    installMatchMedia();
    HTMLElement.prototype.scrollTo = vi.fn();
  });

  it("confirms cancellation from the desktop discovery detail", async () => {
    await confirmCancellation("detail");
  });

  it("confirms cancellation from the compact group modal", async () => {
    mocks.compactLayout = true;
    installMatchMedia();

    await confirmCancellation("modal");
  });
});

describe("StudentGroupsPage discovery filters", () => {
  beforeEach(() => {
    mocks.discoverQueries.length = 0;
    mocks.compactLayout = false;
    installMatchMedia();
    HTMLElement.prototype.scrollTo = vi.fn();
  });

  const lastQuery = () => mocks.discoverQueries.at(-1);

  it("shows only groups with open spots until full groups are turned on", () => {
    render(<StudentGroupsPage initialSection="discover" />);

    expect(lastQuery()).toMatchObject({ availableOnly: true });
    expect(screen.getByText("1 group with open spots")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Show full groups" }));

    expect(lastQuery()?.availableOnly).toBeUndefined();
    expect(screen.getByText("1 group")).toBeInTheDocument();
  });

  it("filters by course and clears every filter at once", () => {
    render(<StudentGroupsPage initialSection="discover" />);

    fireEvent.click(screen.getByRole("button", { name: "EXE201" }));
    expect(lastQuery()).toMatchObject({ courseCode: "EXE201" });
    expect(screen.getByRole("button", { name: "EXE201" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(lastQuery()?.courseCode).toBeUndefined();
    expect(lastQuery()).toMatchObject({ availableOnly: true });
  });

  it("marks groups the student already asked to join", () => {
    render(<StudentGroupsPage initialSection="discover" />);

    expect(
      screen.getByRole("button", { name: "Open Spark Team (requested)" }),
    ).toBeInTheDocument();
  });

  it("moves the filters into a sheet on narrow screens", () => {
    mocks.compactLayout = true;
    installMatchMedia();
    render(<StudentGroupsPage initialSection="discover" />);

    expect(screen.queryByRole("button", { name: "EXE101" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    fireEvent.click(screen.getByRole("button", { name: "EXE101" }));
    fireEvent.click(screen.getByRole("button", { name: "Show results" }));

    expect(lastQuery()).toMatchObject({ courseCode: "EXE101" });
    expect(screen.getByRole("button", { name: "Filters (1)" })).toBeInTheDocument();
  });
});

describe("StudentGroupsPage while the department locks groups", () => {
  beforeEach(() => {
    mocks.lockedCourses = [];
    installMatchMedia();
  });

  it("offers a move request instead of creating a group once every course is locked", () => {
    mocks.lockedCourses = [{ courseCode: "EXE101", currentGroupId: null, term: "FA26" }];
    const { rerender } = render(<StudentGroupsPage />);
    expect(screen.getByRole("button", { name: "Create group" })).toBeInTheDocument();
    expect(screen.getByText("Move requests")).toBeInTheDocument();

    mocks.lockedCourses = [
      ...mocks.lockedCourses,
      { courseCode: "EXE201", currentGroupId: null, term: "FA26" },
    ];
    rerender(<StudentGroupsPage />);
    expect(screen.queryByRole("button", { name: "Create group" })).not.toBeInTheDocument();
    expect(screen.getByText("Move requests")).toBeInTheDocument();
    mocks.lockedCourses = [];
  });
});
