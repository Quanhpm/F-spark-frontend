import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { GroupMoveRequestDto, MyGroupMoveRequestsDto } from "../../types/membership.types";
import { MyMoveRequests } from "./my-move-requests";

const mocks = vi.hoisted(() => ({
  cancel: vi.fn(),
  create: vi.fn(),
  mine: null as MyGroupMoveRequestsDto | null,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const target = { groupNo: "2", instructorName: null, leaderName: "Binh", maxMembers: 6, projectName: null };

vi.mock("../../hooks", () => ({
  useCancelMoveRequest: () => ({ mutateAsync: mocks.cancel }),
  useCreateMoveRequest: () => ({ isPending: false, mutateAsync: mocks.create }),
  useMoveTargets: () => ({
    data: { pages: [{ data: { content: [
      { ...target, id: 2, memberCount: 3, name: "Beta" },
      { ...target, groupNo: "3", id: 3, memberCount: 6, name: "Gamma" },
    ] } }] },
    hasNextPage: false,
  }),
  useMyMoveRequests: () => ({ data: mocks.mine ? { data: mocks.mine } : undefined }),
}));

const request: GroupMoveRequestDto = {
  canRespond: false,
  closedAt: null,
  courseCode: "EXE101",
  createdAt: "2026-12-24T01:00:00Z",
  gradedMilestones: [],
  id: 5,
  reason: "Closer to my idea",
  rejectedBy: null,
  rejectionReason: null,
  source: { id: 1, instructorName: "An", label: "1 · Alpha", memberCount: 4 },
  status: "PENDING",
  steps: [
    { approvedAt: null, headOfSubject: false, person: "An", state: "WAITING", step: "SOURCE_INSTRUCTOR" },
    { approvedAt: null, headOfSubject: false, person: null, state: "LATER", step: "TARGET_INSTRUCTOR" },
  ],
  studentCode: "SE001",
  studentEmail: null,
  studentId: 9,
  studentName: "Mover",
  target: { id: 2, instructorName: null, label: "2 · Beta", memberCount: 3 },
  term: "FA26",
};
const locked = { courseCode: "EXE101", currentGroupId: 1, term: "FA26" };

describe("MyMoveRequests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockResolvedValue({});
    mocks.cancel.mockResolvedValue({});
    mocks.mine = { lockedCourses: [locked], requests: [] };
  });

  it("shows nothing while no course is locked and nothing is pending", () => {
    mocks.mine = { lockedCourses: [], requests: [{ ...request, status: "COMPLETED" }] };
    const { container } = render(<MyMoveRequests />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sends a request for a group with room, with a reason", async () => {
    render(<MyMoveRequests />);
    fireEvent.click(screen.getByRole("button", { name: "Request to move" }));
    const dialog = screen.getByRole("dialog");
    const send = within(dialog).getByRole("button", { name: "Send request" });
    expect(within(dialog).getByRole("button", { name: /3 · Gamma/ })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("button", { name: /2 · Beta/ }));
    expect(send).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Reason"), { target: { value: " Closer to my idea " } });

    mocks.create.mockRejectedValueOnce(new ApiError("Group 2 · Beta is full", 409, null));
    fireEvent.click(send);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("is full");
    fireEvent.click(send);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mocks.create).toHaveBeenLastCalledWith({ reason: "Closer to my idea", targetGroupId: 2 });
  });

  it("offers students without a group to join one", () => {
    mocks.mine = { lockedCourses: [{ ...locked, currentGroupId: null }], requests: [] };
    render(<MyMoveRequests />);
    expect(screen.getByRole("button", { name: "Request to join" })).toBeInTheDocument();
  });

  it("follows a waiting request, also after the course is unlocked, and cancels it", async () => {
    mocks.mine = { lockedCourses: [], requests: [request] };
    render(<MyMoveRequests />);
    expect(screen.getByText("Waiting for approval")).toBeInTheDocument();
    expect(screen.getByText("After the current instructor")).toBeInTheDocument();
    expect(screen.getByText("Nobody assigned yet")).toBeInTheDocument();
    expect(screen.queryByText("Locked by the department")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request to move" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    expect(mocks.cancel).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel request" }));
    await waitFor(() => expect(mocks.cancel).toHaveBeenCalledWith(5));
  });

  it("says why the last request was rejected and allows another one", () => {
    mocks.mine = {
      lockedCourses: [locked],
      requests: [{ ...request, rejectedBy: "An", rejectionReason: "Stay with your team", status: "REJECTED" }],
    };
    render(<MyMoveRequests />);
    expect(screen.getByText(/rejected by An: Stay with your team/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request to move" })).toBeInTheDocument();
  });
});
