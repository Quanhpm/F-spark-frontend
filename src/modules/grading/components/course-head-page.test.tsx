import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CourseHeadPage } from "./course-head-page";

const mocks = vi.hoisted(() => ({
  courses: ["EXE101"] as string[],
  exported: [] as Array<{ courseCode: string; term: string }>,
  progressScopes: [] as Array<{ courseCode: string; term: string }>,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/modules/feedback", () => ({
  useAvailableAcademicTerms: () => ({ data: { data: [{ code: "FA26", status: "OPEN" }] }, isLoading: false }),
}));

vi.mock("./grading-progress-card", () => ({
  HeadGradingProgressCard: (scope: { courseCode: string; term: string }) => {
    mocks.progressScopes.push(scope);
    return <p>Progress of {scope.courseCode} in {scope.term}</p>;
  },
}));

vi.mock("../hooks", () => ({
  useArchivedGradeTerms: () => ({ data: { data: ["SU26"] }, isLoading: false }),
  useExportCourseGrades: () => ({
    isPending: false,
    mutateAsync: (scope: { courseCode: string; term: string }) => {
      mocks.exported.push(scope);
      return Promise.resolve(new Blob());
    },
  }),
  useHeadedCourses: () => ({ data: { data: mocks.courses }, isLoading: false }),
}));

describe("CourseHeadPage", () => {
  beforeEach(() => {
    mocks.courses = ["EXE101"];
    mocks.exported = [];
    mocks.progressScopes = [];
  });

  it("shows the course's progress and exports every group of the chosen term", () => {
    render(<CourseHeadPage />);

    expect(screen.getByText("Progress of EXE101 in FA26")).toBeInTheDocument();
    // One course only: no course picker.
    expect(screen.queryByLabelText("Course")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Term"), { target: { value: "SU26" } });
    expect(screen.getByText("Progress of EXE101 in SU26")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Export all EXE101 groups" }));
    expect(mocks.exported).toEqual([{ courseCode: "EXE101", term: "SU26" }]);
  });

  it("tells an instructor who heads no course that the page is not for them", () => {
    mocks.courses = [];
    render(<CourseHeadPage />);

    expect(screen.getByText("You are not the head of a subject")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Export/ })).not.toBeInTheDocument();
  });
});
