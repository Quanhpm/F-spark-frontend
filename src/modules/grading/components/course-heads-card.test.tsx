import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CourseHeadsCard } from "./course-heads-card";

const mocks = vi.hoisted(() => ({
  assigned: [] as Array<{ courseCode: string; accountId: number | null }>,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/modules/users", () => ({
  useAdminUsers: () => ({
    data: {
      data: {
        content: [
          { code: "ThanhNTL2", email: "thanh@fpt.edu.vn", fullName: "Thanh Lecturer", id: 11 },
          { code: "AnTC4", email: "an@fpt.edu.vn", fullName: "An Lecturer", id: 12 },
        ],
      },
    },
    isLoading: false,
  }),
}));

vi.mock("../hooks", () => ({
  useAssignCourseHead: () => ({
    isPending: false,
    mutateAsync: (variables: { courseCode: string; accountId: number | null }) => {
      mocks.assigned.push(variables);
      return Promise.resolve({
        data: { ...variables, instructorCode: null, instructorId: variables.accountId, instructorName: "An Lecturer" },
      });
    },
  }),
  useCourseHeads: () => ({
    data: {
      data: [
        { accountId: 11, assignedAt: null, courseCode: "EXE101", instructorCode: "ThanhNTL2", instructorEmail: "thanh@fpt.edu.vn", instructorId: 5, instructorName: "Thanh Lecturer" },
        { accountId: null, assignedAt: null, courseCode: "EXE201", instructorCode: null, instructorEmail: null, instructorId: null, instructorName: null },
      ],
    },
    isError: false,
    isLoading: false,
  }),
}));

describe("CourseHeadsCard", () => {
  beforeEach(() => {
    mocks.assigned = [];
  });

  it("shows each course's head and saves a new pick or None", async () => {
    render(<CourseHeadsCard />);

    expect(screen.getByLabelText("Head of subject for EXE101")).toHaveValue("11");
    expect(screen.getByLabelText("Head of subject for EXE201")).toHaveValue("");

    fireEvent.change(screen.getByLabelText("Head of subject for EXE201"), { target: { value: "12" } });
    fireEvent.change(screen.getByLabelText("Head of subject for EXE101"), { target: { value: "" } });

    await waitFor(() =>
      expect(mocks.assigned).toEqual([
        { accountId: 12, courseCode: "EXE201" },
        { accountId: null, courseCode: "EXE101" },
      ]),
    );
  });
});
