import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InstructorGradingPage, scrollPageUntilMatrixVisible } from "./instructor-grading-page";

const mocks = vi.hoisted(() => ({
  reopened: [] as string[],
  closed: false,
  dashboardQueries: [] as unknown[],
  exported: [] as unknown[],
  graded: [] as unknown[],
  // Overrides for the open term's milestone column.
  openColumn: {} as Record<string, unknown>,
  members: [] as unknown[],
  matrix: undefined as unknown,
}));

function status(archived: boolean, term: string) {
  return {
    archived,
    contributionsComplete: true,
    deadlineAt: null,
    gradeComplete: true,
    graded: true,
    groupId: archived ? 2 : 1,
    groupName: archived ? "Old group" : "Open group",
    groupNo: "1",
    late: false,
    maxScoreSnapshot: 10,
    milestoneId: archived ? 20 : 10,
    milestoneTitle: "Checkpoint 4",
    moderatedScore: archived ? 8 : null,
    score: 10,
    submissionStatus: null,
    submitted: false,
    submittedAt: null,
    term,
    termClosed: archived,
  };
}

vi.mock("../hooks", () => ({
  useArchivedGradeTerms: () => ({ data: { data: ["SU26"] } }),
  useExportGrades: () => ({ isPending: false, mutate: (query: unknown) => mocks.exported.push(query) }),
  useGradeGroup: () => ({
    isPending: false,
    mutateAsync: async (payload: unknown) => {
      mocks.graded.push(payload);
    },
  }),
  useReopenContributions: () => ({ isPending: false, mutate: (reason: string) => mocks.reopened.push(reason) }),
  // React Query keeps the same data object between renders; the mock must too, or the
  // dialog's form would reset on every render.
  useGroupGradeMatrix: () => (mocks.matrix ??= {
    data: {
      data: {
        attendanceWeight: 0,
        members: mocks.members,
        milestones: [
          {
            approvedCount: 1,
            contributionAgreementStatus: "AGREED",
            contributionsComplete: true,
            groupGrade: { feedback: null, score: 10 },
            maxScore: 10,
            milestoneId: 20,
            moderated: true,
            moderatedGroupScore: 8,
            requiredCount: 1,
          },
          {
            approvedCount: 1,
            contributionAgreementStatus: "AGREED",
            contributionsComplete: true,
            groupGrade: { feedback: null, score: 10 },
            maxScore: 10,
            graded: true,
            lastReopen: null,
            milestoneId: 10,
            moderated: false,
            moderatedGroupScore: null,
            requiredCount: 1,
            ...mocks.openColumn,
          },
        ],
        moderation: { type: "PERCENT", value: 80 },
      },
    },
    isLoading: false,
  }),
}));

vi.mock("@/modules/dashboards", () => ({
  useInstructorMilestoneDashboard: (query: { term?: string }) => {
    mocks.dashboardQueries.push(query);
    return {
      data: { data: query.term === "SU26" ? [status(true, "SU26")] : [{ ...status(false, "FA26"), termClosed: mocks.closed }] },
      isLoading: false,
    };
  },
}));

vi.mock("@/modules/groups", () => ({
  useInstructorGroups: () => ({ data: { data: [{ courseCode: "EXE101", term: "FA26" }] } }),
}));

describe("scrollPageUntilMatrixVisible", () => {
  function matrixBox(top: number, bottom: number) {
    const node = document.createElement("div");
    node.getBoundingClientRect = () => ({ bottom, top } as DOMRect);
    const cleanup = scrollPageUntilMatrixVisible(node);
    return { cleanup, node };
  }

  function wheel(node: HTMLElement, deltaY: number) {
    const event = new WheelEvent("wheel", { cancelable: true, deltaY });
    node.dispatchEvent(event);
    return event;
  }

  it("scrolls the page first while the bottom of the matrix is below the window", () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => undefined);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(900);
    const { cleanup, node } = matrixBox(500, 1160);

    expect(wheel(node, 100).defaultPrevented).toBe(true);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 100 });
    // Only as far as needed to bring the bottom edge into view.
    wheel(node, 400);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 260 });
    cleanup?.();
    vi.restoreAllMocks();
  });

  it("scrolls the page back first while the top of the matrix is above the window", () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => undefined);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(900);
    const { node } = matrixBox(-80, 800);

    expect(wheel(node, -200).defaultPrevented).toBe(true);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -80 });
    vi.restoreAllMocks();
  });

  it("lets the matrix scroll on its own once it is fully on screen", () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => undefined);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(900);
    const { node } = matrixBox(20, 880);

    expect(wheel(node, 100).defaultPrevented).toBe(false);
    expect(wheel(node, -100).defaultPrevented).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

describe("InstructorGradingPage", () => {
  beforeEach(() => {
    mocks.closed = false;
    mocks.reopened = [];
    mocks.exported = [];
    mocks.graded = [];
    mocks.openColumn = {};
    mocks.members = [];
    mocks.matrix = undefined;
  });

  function member(studentId: number, name: string, decision: "AGREE" | "REQUEST_CHANGES" | null) {
    return {
      attendanceScore: null,
      fapClassCode: null,
      milestoneScores: [{ agreementDecision: decision, contributionPercent: 100, milestoneId: 10 }],
      studentCode: `SE${studentId}`,
      studentId,
      studentName: name,
    };
  }

  const ungradedPending = {
    approvedCount: 1,
    contributionAgreementStatus: "PENDING",
    graded: false,
    groupGrade: null,
    requiredCount: 3,
  };

  it("lets the instructor grade while members have not responded, after confirming", async () => {
    mocks.openColumn = ungradedPending;
    mocks.members = [member(1, "Leader", "AGREE"), member(2, "Quiet", null), member(3, "Silent", null)];
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));

    expect(screen.getByText("Đã đồng ý 1/3")).toBeInTheDocument();
    expect(screen.getAllByText("Pending")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText(/Score/), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Grade" }));

    expect(screen.getByText(/The 2 members who have not responded will be recorded as "No objection"/)).toBeInTheDocument();
    expect(mocks.graded).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Grade anyway" }));
    await waitFor(() => expect(mocks.graded).toEqual([{ feedback: undefined, score: 8 }]));
  });

  it("blocks grading while a member's request for changes is open", () => {
    mocks.openColumn = { ...ungradedPending, contributionAgreementStatus: "CHANGES_REQUESTED", approvedCount: 0 };
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));

    expect(screen.getByText("Có thành viên yêu cầu sửa tỷ lệ đóng góp")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Grade" })).toBeDisabled();
  });

  it("blocks grading until the leader has entered every member's percentage", () => {
    mocks.openColumn = { ...ungradedPending, contributionAgreementStatus: "NOT_SUBMITTED", contributionsComplete: false };
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));

    expect(screen.getByText("Nhóm chưa nộp đủ tỷ lệ đóng góp")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Grade" })).toBeDisabled();
  });

  it("shows members who never responded as No objection once graded", () => {
    mocks.openColumn = { approvedCount: 1, contributionAgreementStatus: "NO_OBJECTION", requiredCount: 2 };
    mocks.members = [member(1, "Leader", "AGREE"), member(2, "Quiet", null)];
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));

    expect(screen.getByText("No objection")).toBeInTheDocument();
    expect(screen.queryByText("Pending")).not.toBeInTheDocument();
    // Regrading needs no confirmation.
    fireEvent.click(screen.getByRole("button", { name: "Save Grade" }));
    expect(screen.queryByRole("button", { name: "Grade anyway" })).not.toBeInTheDocument();
  });

  it("grades groups of open terms", () => {
    render(<InstructorGradingPage />);
    expect(screen.queryByText("Archived")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));
    expect(screen.getByRole("button", { name: "Save Grade" })).toBeEnabled();
  });

  it("reopens contributions only with a reason", () => {
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));
    fireEvent.click(screen.getByRole("button", { name: "Reopen contributions" }));
    const confirm = screen.getByRole("button", { name: "Remove grade and reopen" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Reason for reopening"), { target: { value: "Split was wrong" } });
    fireEvent.click(confirm);
    expect(mocks.reopened).toEqual(["Split was wrong"]);
  });

  it("locks grading once the term is closed, before it is archived", () => {
    mocks.closed = true;
    render(<InstructorGradingPage />);
    expect(screen.getByText("Term closed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Grade" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.queryByRole("button", { name: "Save Grade" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reopen contributions" })).not.toBeInTheDocument();
  });

  it("shows an archived term read-only and exports it", () => {
    render(<InstructorGradingPage />);
    fireEvent.change(screen.getByLabelText("Academic Term"), { target: { value: "SU26" } });

    expect(screen.getByText("Old group")).toBeInTheDocument();
    expect(screen.getByText("Archived")).toBeInTheDocument();
    expect(screen.getByText("After 8/10")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Grade" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Export Excel" }));
    expect(mocks.exported).toEqual([{ courseCode: undefined, term: "SU26" }]);

    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getByText(/This term is closed/)).toBeInTheDocument();
    expect(screen.getByDisplayValue("10")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save Grade" })).not.toBeInTheDocument();
  });
});
