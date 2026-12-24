import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GroupDetailDto } from "../../types";
import { ActiveGroupWorkspace } from "./active-group-workspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../hooks", () => {
  const mutation = () => ({ isPending: false, mutateAsync: vi.fn() });
  return {
    useCancelInvitation: mutation,
    useGroupInvitations: () => ({ data: { data: [] } }),
    useLeaveGroup: mutation,
    useRemoveMember: mutation,
    useTransferLeadership: mutation,
    useUpdateGroup: mutation,
  };
});
vi.mock("../move-request-inbox", () => ({ MoveRequestInbox: () => null }));
vi.mock("./my-move-requests", () => ({ MyMoveRequests: () => null }));
vi.mock("../recruitment-needs", () => ({ RecruitmentNeeds: () => null }));
vi.mock("./group-form-modal", () => ({ GroupFormModal: () => null }));
vi.mock("./instructor-registration-card", () => ({ InstructorRegistrationCard: () => null }));
vi.mock("./invitation-list", () => ({ InvitationList: () => null }));
vi.mock("./join-request-section", () => ({ JoinRequestSection: () => null }));
vi.mock("./meeting-booking-section", () => ({ MeetingBookingSection: () => null }));

const group = {
  courseCode: "EXE101",
  groupNo: "1",
  id: 1,
  isLock: false,
  leader: { email: "leader@fpt.edu.vn", fullName: "Leader" },
  members: [
    { email: "leader@fpt.edu.vn", fullName: "Leader", role: "LEADER", studentCode: "SE1", studentId: 1 },
    { email: "member@fpt.edu.vn", fullName: "Member", role: "MEMBER", studentCode: "SE2", studentId: 2 },
  ],
  name: "Alpha",
  recruitmentNeeds: [],
  studentReadOnly: false,
  term: "FA26",
} as unknown as GroupDetailDto;

describe("ActiveGroupWorkspace membership lock", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lets the leader manage members while the group is open, without a lock of their own", () => {
    render(<ActiveGroupWorkspace group={group} sessionEmail="leader@fpt.edu.vn" />);
    for (const name of ["Edit group", "Invite member", "Leave group", "Make leader", "Remove"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: /lock group/i })).not.toBeInTheDocument();
  });

  it("keeps only editing and handing over the leadership once the department locks it", () => {
    render(<ActiveGroupWorkspace group={{ ...group, isLock: true }} sessionEmail="leader@fpt.edu.vn" />);
    expect(screen.getByText(/Locked by the department/)).toBeInTheDocument();
    for (const name of ["Edit group", "Make leader"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    for (const name of ["Invite member", "Leave group", "Remove", /lock group/i]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });
});
