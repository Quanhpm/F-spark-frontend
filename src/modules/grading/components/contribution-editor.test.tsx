import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MemberRow } from "../types";
import { ContributionEditor } from "./contribution-editor";

const mocks = vi.hoisted(() => ({ saved: [] as unknown[] }));

vi.mock("../hooks", () => ({
  useRespondToContributions: () => ({ isPending: false, mutate: vi.fn() }),
  useUpdateContributions: () => ({
    isPending: false,
    mutateAsync: async (payload: unknown) => {
      mocks.saved.push(payload);
    },
  }),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

function member(studentId: number, name: string, percent: number, agreed: boolean): MemberRow {
  return {
    attendanceScore: null,
    complete: false,
    fapClassCode: null,
    milestoneScores: [
      {
        agreementDecision: agreed ? "AGREE" : null,
        agreementReason: null,
        agreementRespondedAt: null,
        calculatedScore: null,
        complete: false,
        contributionPercent: percent,
        milestoneId: 5,
        moderatedScore: null,
        adjustment: null,
        adjustmentReason: null,
      },
    ],
    studentCode: `SE${studentId}`,
    studentId,
    studentName: name,
    totalScore: null,
  };
}

function renderEditor(
  props: {
    agreementStatus?: "PENDING" | "AGREED" | "CHANGES_REQUESTED" | "NO_OBJECTION";
    approvedCount?: number;
    isGraded?: boolean;
  } = {},
) {
  const approvedCount = props.approvedCount ?? 2;
  return render(
    <ContributionEditor
      agreementStatus={props.agreementStatus ?? "AGREED"}
      approvedCount={approvedCount}
      contributionRevision={2}
      currentStudentId={1}
      groupId={9}
      isGraded={props.isGraded ?? false}
      leaderStudentId={1}
      members={[member(1, "Leader", 100, approvedCount > 0), member(2, "Member", 90, approvedCount > 1)]}
      milestoneId={5}
      milestoneTitle="Outcome 1"
      requiredCount={2}
    />,
  );
}

describe("ContributionEditor", () => {
  beforeEach(() => {
    mocks.saved = [];
  });

  it("does not let the leader save an unchanged split", () => {
    renderEditor();
    expect(screen.getByRole("button", { name: "Save Contributions" })).toBeDisabled();
    expect(screen.getByText(/To confirm this split, use Agree above/)).toBeInTheDocument();
  });

  it("warns before a new split clears the agreements already given", async () => {
    renderEditor();
    fireEvent.change(screen.getByLabelText("Member contribution percentage"), { target: { value: "80" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Contributions" }));

    expect(screen.getByText(/2 of 2 members already agreed to revision 2/)).toBeInTheDocument();
    expect(mocks.saved).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Save new revision" }));
    await waitFor(() =>
      expect(mocks.saved).toEqual([
        {
          items: [
            { contributionPercent: 100, studentId: 1 },
            { contributionPercent: 80, studentId: 2 },
          ],
        },
      ]),
    );
  });

  it("saves a changed split straight away when nobody has agreed yet", async () => {
    renderEditor({ agreementStatus: "PENDING", approvedCount: 0 });
    fireEvent.change(screen.getByLabelText("Member contribution percentage"), { target: { value: "80" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Contributions" }));
    await waitFor(() => expect(mocks.saved).toHaveLength(1));
  });

  it("tells the group that members who did not respond before grading raised no objection", () => {
    renderEditor({ agreementStatus: "NO_OBJECTION", approvedCount: 1, isGraded: true });
    // The milestone status, and the member who never responded.
    expect(screen.getAllByText("No objection")).toHaveLength(2);
    expect(screen.getByText("Agreed")).toBeInTheDocument();
    expect(screen.queryByText("Pending agreement")).not.toBeInTheDocument();
    expect(screen.getByText(/Members who did not respond are counted as raising no objection/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agree" })).not.toBeInTheDocument();
  });

  it("lets the leader resend the same split after a member asked for changes", () => {
    renderEditor({ agreementStatus: "CHANGES_REQUESTED", approvedCount: 0 });
    expect(screen.getByRole("button", { name: "Save Contributions" })).toBeEnabled();
  });
});
