import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AdminGradingSetupPage } from "./admin-grading-setup-page";

const mutation = { isPending: false, mutateAsync: vi.fn() };

function policy(courseCode: string, attendanceWeight: number) {
  return {
    attendanceWeight,
    configured: true,
    courseCode,
    defaultAttendanceWeight: courseCode === "EXE101" ? 15 : 0,
    groupCount: 3,
    term: "FA26",
    updatedAt: null,
    updatedBy: null,
  };
}

vi.mock("@/modules/feedback", () => ({
  useAcademicTerms: () => ({ data: { data: { content: [{ code: "FA26", status: "OPEN" }] } }, isLoading: false }),
}));

vi.mock("@/modules/grading", () => ({
  CourseHeadsCard: () => null,
  GradeModerationCard: () => null,
  GradingProgressCard: () => null,
}));

vi.mock("../hooks", () => ({
  useAssignFapClass: () => mutation,
  useFapEnrollments: () => ({ data: { data: [] }, isLoading: false }),
  useGradePolicies: () => ({ data: { data: [policy("EXE101", 15), policy("EXE201", 0)] }, isLoading: false }),
  useRebuildFapClasses: () => mutation,
  useSeedDefaultMilestones: () => mutation,
  useUpdateGradePolicy: () => mutation,
}));

describe("AdminGradingSetupPage", () => {
  it("uses FAP classes and an attendance share for EXE101 only", () => {
    render(<AdminGradingSetupPage />);

    expect(screen.getByLabelText("Constructivism share for EXE101")).toHaveValue("15");
    expect(screen.queryByLabelText("Constructivism share for EXE201")).not.toBeInTheDocument();
    expect(screen.getByText("No FAP classes; graded on milestones only")).toBeInTheDocument();
    expect(screen.getByText("FAP classes · EXE101")).toBeInTheDocument();
    expect(screen.queryByText("FAP classes · EXE201")).not.toBeInTheDocument();
  });
});
