import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InstructorGradingPage, watchMatrixOverflow } from "./instructor-grading-page";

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
  attendance: [] as { note: string | null; status: string; studentId: number }[][],
  dashboardAttendance: null as unknown,
}));

type MatrixMember = { milestoneScores: { checkpointAttendance?: unknown }[]; studentId: number };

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
  // Answers with a new matrix object holding the saved marks, as the server does.
  useSaveCheckpointAttendance: () => ({
    isPending: false,
    mutate: (payload: { attendances: (typeof mocks.attendance)[number] }, options: { onSuccess: () => void }) => {
      mocks.attendance.push(payload.attendances);
      const next = structuredClone(mocks.matrix) as { data: { data: { members: MatrixMember[] } } };
      payload.attendances.forEach(({ note, status: marked, studentId }) => {
        next.data.data.members.find((item) => item.studentId === studentId)!.milestoneScores[0].checkpointAttendance = {
          markedAt: "2026-12-24T07:00:00Z",
          markedBy: "Instructor One",
          note,
          status: marked,
        };
      });
      mocks.matrix = next;
      options.onSuccess();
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
      data: { data: query.term === "SU26" ? [status(true, "SU26")] : [{ ...status(false, "FA26"), termClosed: mocks.closed, attendance: mocks.dashboardAttendance }] },
      isLoading: false,
    };
  },
}));

vi.mock("@/modules/groups", () => ({
  useInstructorGroups: () => ({ data: { data: [{ courseCode: "EXE101", term: "FA26" }] } }),
}));

describe("watchMatrixOverflow", () => {
  function matrix(boxWidth: number, tableWidth: number) {
    const box = document.createElement("div");
    const table = document.createElement("table");
    box.appendChild(table);
    Object.defineProperty(box, "clientWidth", { configurable: true, value: boxWidth });
    Object.defineProperty(table, "offsetWidth", { configurable: true, value: tableWidth });
    return { box, table };
  }

  it("lets the page scroll the matrix while its columns fit", () => {
    const onChange = vi.fn();
    watchMatrixOverflow(matrix(1250, 1250).box, onChange);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("asks for a horizontal scrollbar once the columns are wider than the box, and again on resize", () => {
    const observed: ResizeObserverCallback[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          observed.push(callback);
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const { box } = matrix(1250, 1440);
    const onChange = vi.fn();
    const cleanup = watchMatrixOverflow(box, onChange);
    expect(onChange).toHaveBeenLastCalledWith(true);

    Object.defineProperty(box, "clientWidth", { configurable: true, value: 1500 });
    observed[0]([], {} as ResizeObserver);
    expect(onChange).toHaveBeenLastCalledWith(false);

    cleanup?.();
    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();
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
    mocks.attendance = [];
    mocks.dashboardAttendance = null;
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

  it("adjusts one member after the contribution share, only with a reason", async () => {
    const quiet = member(2, "Quiet", "AGREE");
    mocks.openColumn = { groupGrade: { feedback: null, score: 8 } };
    mocks.members = [
      member(1, "Leader", "AGREE"),
      { ...quiet, milestoneScores: [{ ...quiet.milestoneScores[0], contributionPercent: 80 }] },
    ];
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));
    const save = screen.getByRole("button", { name: "Save Grade" });
    const points = screen.getByLabelText("Adjustment for Quiet");
    expect(screen.getByText("6.4")).toBeInTheDocument();
    expect(screen.queryByLabelText("Reason for Quiet")).not.toBeInTheDocument();

    fireEvent.change(points, { target: { value: "0.125" } });
    expect(screen.getByText(/up to 2 decimals/)).toBeInTheDocument();
    expect(save).toBeDisabled();

    fireEvent.change(points, { target: { value: "+0,5" } });
    expect(screen.getByText("6.9")).toBeInTheDocument();
    expect(screen.getByText("Reason is required")).toBeInTheDocument();
    expect(save).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Reason for Quiet"), { target: { value: " Led the demo " } });
    fireEvent.click(save);
    await waitFor(() =>
      expect(mocks.graded).toEqual([
        { feedback: undefined, memberAdjustments: [{ adjustment: 0.5, reason: "Led the demo", studentId: 2 }], score: 8 },
      ]),
    );
  });

  it("shows saved adjustments and removes one that is cleared", async () => {
    const leader = member(1, "Leader", "AGREE");
    mocks.members = [
      { ...leader, milestoneScores: [{ ...leader.milestoneScores[0], adjustment: -1.5, adjustmentReason: "Missed reviews" }] },
    ];
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Grade" }));
    expect(screen.getByLabelText("Adjustment for Leader")).toHaveValue("-1.5");
    expect(screen.getByLabelText("Reason for Leader")).toHaveValue("Missed reviews");
    expect(screen.getByText("8.5")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Adjustment for Leader"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Grade" }));
    await waitFor(() =>
      expect(mocks.graded).toEqual([
        { feedback: undefined, memberAdjustments: [{ adjustment: 0, reason: undefined, studentId: 1 }], score: 10 },
      ]),
    );
  });

  it("only shows the adjustment once the term is closed", () => {
    const leader = member(1, "Leader", "AGREE");
    mocks.closed = true;
    mocks.members = [
      { ...leader, milestoneScores: [{ ...leader.milestoneScores[0], adjustment: -1.5, adjustmentReason: "Missed reviews" }] },
    ];
    render(<InstructorGradingPage />);
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getByText("Adjusted by -1.5: Missed reviews")).toBeInTheDocument();
    expect(screen.queryByLabelText("Adjustment for Leader")).not.toBeInTheDocument();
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

  describe("checkpoint attendance", () => {
    const mark = (name: string, status: string) =>
      fireEvent.click(
        within(screen.getByRole("radiogroup", { name: `Attendance for ${name}` })).getByRole("radio", { name: status }),
      );
    const saveAttendance = () => fireEvent.click(screen.getByRole("button", { name: "Save checkpoint attendance" }));

    it("is saved before the group submitted contributions, sending only the marked members", () => {
      mocks.openColumn = {
        contributionAgreementStatus: "NOT_SUBMITTED",
        contributionsComplete: false,
        graded: false,
        groupGrade: null,
      };
      mocks.members = [member(1, "Leader", null), member(2, "Quiet", null)];
      render(<InstructorGradingPage />);
      fireEvent.click(screen.getByRole("button", { name: "Grade" }));

      expect(screen.getByText("2 not marked")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Save checkpoint attendance" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Save Grade" })).toBeDisabled();
      mark("Quiet", "Absent");
      fireEvent.change(screen.getByLabelText("Attendance note for Quiet"), { target: { value: " Sick " } });
      expect(screen.getByText("1 absent · 1 not marked")).toBeInTheDocument();
      expect(screen.getByText("Not saved yet")).toBeInTheDocument();
      saveAttendance();

      expect(mocks.attendance).toEqual([[{ note: "Sick", status: "ABSENT", studentId: 2 }]]);
      expect(mocks.graded).toHaveLength(0);
      expect(screen.getByText(/^Saved .* by Instructor One$/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Save checkpoint attendance" })).toBeDisabled();
    });

    it("keeps the score, feedback and adjustment being typed when attendance is saved", async () => {
      mocks.openColumn = { graded: false, groupGrade: null };
      mocks.members = [member(1, "Leader", "AGREE"), member(2, "Quiet", "AGREE")];
      render(<InstructorGradingPage />);
      fireEvent.click(screen.getByRole("button", { name: "Grade" }));
      fireEvent.change(screen.getByLabelText(/^Score/), { target: { value: "7.5" } });
      fireEvent.change(screen.getByPlaceholderText(/Enter comments/), { target: { value: "Good demo" } });
      fireEvent.change(screen.getByLabelText("Adjustment for Quiet"), { target: { value: "-1" } });
      fireEvent.change(screen.getByLabelText("Reason for Quiet"), { target: { value: "Absent" } });

      fireEvent.click(screen.getByRole("button", { name: "Mark all present" }));
      mark("Quiet", "Late");
      // The grade cannot be saved over marks that would be lost.
      fireEvent.click(screen.getByRole("button", { name: "Save Grade" }));
      expect(mocks.graded).toHaveLength(0);
      saveAttendance();

      expect(mocks.attendance).toEqual([
        [
          { note: null, status: "PRESENT", studentId: 1 },
          { note: null, status: "LATE", studentId: 2 },
        ],
      ]);
      expect(screen.getByLabelText(/^Score/)).toHaveValue(7.5);
      expect(screen.getByPlaceholderText(/Enter comments/)).toHaveValue("Good demo");
      fireEvent.click(screen.getByRole("button", { name: "Save Grade" }));
      await waitFor(() =>
        expect(mocks.graded).toEqual([
          { feedback: "Good demo", memberAdjustments: [{ adjustment: -1, reason: "Absent", studentId: 2 }], score: 7.5 },
        ]),
      );
    });

    it("can only be viewed once the term is closed", () => {
      mocks.closed = true;
      const absent = member(2, "Quiet", "AGREE");
      mocks.members = [
        member(1, "Leader", "AGREE"),
        {
          ...absent,
          milestoneScores: [
            {
              ...absent.milestoneScores[0],
              checkpointAttendance: { markedAt: "2026-12-24T07:00:00Z", markedBy: null, note: "Sick", status: "ABSENT" },
            },
          ],
        },
      ];
      render(<InstructorGradingPage />);
      fireEvent.click(screen.getByRole("button", { name: "View" }));

      const section = within(screen.getByRole("region", { name: "Checkpoint attendance" }));
      expect(section.getByText("Not marked")).toBeInTheDocument();
      expect(section.getByText("Absent")).toBeInTheDocument();
      expect(section.getByText("Note: Sick")).toBeInTheDocument();
      expect(section.queryByRole("radio")).not.toBeInTheDocument();
      expect(section.queryByRole("button")).not.toBeInTheDocument();
    });

    it("shows in the matrix how many members took part", () => {
      const { unmount } = render(<InstructorGradingPage />);
      expect(screen.queryByText(/attended/)).not.toBeInTheDocument();
      unmount();
      mocks.dashboardAttendance = { attended: 3, marked: 4, total: 4 };
      render(<InstructorGradingPage />);
      expect(screen.getByText("3/4 attended")).toBeInTheDocument();
    });
  });
});
