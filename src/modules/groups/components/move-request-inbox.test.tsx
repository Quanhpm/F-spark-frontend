import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { GroupMoveRequestDto } from "../types/membership.types";
import { MoveRequestInbox } from "./move-request-inbox";

const mocks = vi.hoisted(() => ({
  approve: vi.fn(),
  reject: vi.fn(),
  requests: [] as GroupMoveRequestDto[],
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("../hooks", () => ({
  useApproveMoveRequest: () => ({ mutateAsync: mocks.approve }),
  useMoveRequestInbox: () => ({ data: { data: mocks.requests } }),
  useRejectMoveRequest: () => ({ mutateAsync: mocks.reject }),
}));

const request: GroupMoveRequestDto = {
  canRespond: true,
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
    { approvedAt: "2026-12-24T02:00:00Z", headOfSubject: false, person: "An", state: "APPROVED", step: "SOURCE_INSTRUCTOR" },
    { approvedAt: null, headOfSubject: true, person: "Hoang", state: "WAITING", step: "TARGET_INSTRUCTOR" },
    { approvedAt: null, headOfSubject: false, person: "Binh", state: "WAITING", step: "TARGET_LEADER" },
  ],
  studentCode: "SE001",
  studentEmail: "mover@fpt.edu.vn",
  studentId: 9,
  studentName: "Mover",
  target: { id: 2, instructorName: null, label: "2 · Beta", memberCount: 3 },
  term: "FA26",
};

describe("MoveRequestInbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.approve.mockResolvedValue({ data: { ...request, status: "COMPLETED" } });
    mocks.reject.mockResolvedValue({});
    mocks.requests = [request];
  });

  it("is hidden while nothing waits", () => {
    mocks.requests = [];
    const { container } = render(<MoveRequestInbox />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows who still has to approve and approves without shares when nothing is graded", async () => {
    render(<MoveRequestInbox />);
    expect(screen.getByText("Closer to my idea")).toBeInTheDocument();
    expect(screen.getByText("New group's instructor (head of subject)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(mocks.approve).toHaveBeenCalledWith({ requestId: 5, shares: [] }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("asks for a valid share of every graded checkpoint and previews the score", async () => {
    mocks.requests = [{
      ...request,
      gradedMilestones: [
        { groupScore: 6, maxScore: 10, milestoneId: 31, suggestedPercent: 70, title: "Checkpoint 1" },
        { groupScore: 8, maxScore: 10, milestoneId: 32, suggestedPercent: null, title: "Checkpoint 2" },
      ],
    }];
    render(<MoveRequestInbox />);
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog");
    const first = within(dialog).getByLabelText("Contribution for Checkpoint 1, percent");
    const second = within(dialog).getByLabelText("Contribution for Checkpoint 2, percent");
    const confirm = within(dialog).getByRole("button", { name: "Approve" });
    expect(first).toHaveValue("70");
    expect(within(dialog).getByText("Student gets 4.2 (70%)")).toBeInTheDocument();
    expect(confirm).toBeDisabled();

    for (const invalid of ["101", "-1", "abc", "50.123"]) {
      fireEvent.change(second, { target: { value: invalid } });
      expect(confirm).toBeDisabled();
    }
    fireEvent.change(first, { target: { value: "80" } });
    fireEvent.change(second, { target: { value: "0" } });
    expect(within(dialog).getByText("Student gets 4.8 (80%)")).toBeInTheDocument();

    mocks.approve.mockRejectedValueOnce(new ApiError("Group 2 · Beta is full", 409, null));
    fireEvent.click(confirm);
    expect(await within(dialog).findByText("Group 2 · Beta is full")).toBeInTheDocument();
    fireEvent.click(confirm);
    await waitFor(() => expect(mocks.approve).toHaveBeenLastCalledWith({
      requestId: 5,
      shares: [
        { contributionPercent: 80, milestoneId: 31 },
        { contributionPercent: 0, milestoneId: 32 },
      ],
    }));
  });

  it("rejects with an optional reason", async () => {
    render(<MoveRequestInbox />);
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), { target: { value: " Stay " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(mocks.reject).toHaveBeenCalledWith({ reason: "Stay", requestId: 5 }));
  });
});
