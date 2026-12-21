import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MentorMeetingDto } from "../types";
import { MeetingDetailsDialog } from "./meeting-details-dialog";

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));

vi.mock("../hooks", () => ({
  useCancelMeeting: () => ({ isPending: false, mutateAsync: mocks.mutateAsync }),
}));

vi.mock("@/modules/features", () => ({
  useAdminFeatures: () => ({ data: undefined }),
  useFeatureEnabled: () => ({ enabled: true, isLoading: false }),
}));

const meeting = {
  bookedByStudentCode: "SE990001",
  bookedByStudentId: 1,
  bookedByStudentName: "Test Leader One",
  cancelReason: null,
  canceledAt: null,
  completedAt: null,
  createdAt: "2026-12-21T05:00:00Z",
  endAt: "2026-12-22T01:15:00Z",
  evidenceImageUrl: null,
  evidenceSubmittedAt: null,
  evidenceSubmittedByStudentId: null,
  evidenceSubmittedByStudentName: null,
  googleSyncStatus: "SYNCED",
  groupId: 42,
  groupName: "FAP Grade Test",
  groupNo: "901",
  id: 100,
  leaderConfirmedAt: null,
  leaderConfirmedByStudentId: null,
  meetLink: "https://meet.google.com/abc-defg-hij",
  mentorCode: "MT210",
  mentorConfirmedAt: null,
  mentorId: 5,
  mentorName: "Mentor One",
  note: null,
  slotId: 99,
  startAt: "2026-12-21T23:00:00Z",
  status: "SCHEDULED",
  updatedAt: "2026-12-21T05:00:00Z",
} as MentorMeetingDto;

describe("MeetingDetailsDialog", () => {
  beforeEach(() => {
    mocks.mutateAsync.mockReset();
    mocks.mutateAsync.mockResolvedValue({});
    mocks.toastSuccess.mockReset();
  });

  it("cancels a scheduled meeting with a reason and closes", async () => {
    const onClose = vi.fn();
    render(<MeetingDetailsDialog meeting={meeting} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel meeting" }));
    const confirm = screen.getByRole("button", { name: "Cancel meeting" });
    expect(confirm).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Cancellation reason/), {
      target: { value: "Mentor is sick" },
    });
    fireEvent.click(confirm);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      groupId: 42,
      meetingId: 100,
      reason: "Mentor is sick",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Meeting canceled.");
  });

  it("goes back to the details when the cancel is dismissed", () => {
    const onClose = vi.fn();
    render(<MeetingDetailsDialog meeting={meeting} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel meeting" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Booked meeting")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it("offers no cancel once the meeting is no longer scheduled", () => {
    render(
      <MeetingDetailsDialog meeting={{ ...meeting, status: "COMPLETED" }} onClose={vi.fn()} />,
    );

    expect(screen.queryByRole("button", { name: "Cancel meeting" })).not.toBeInTheDocument();
  });
});
