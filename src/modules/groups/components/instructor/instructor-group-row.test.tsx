import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { InstructorGroupBoardItemDto } from "../../types/instructor-groups.types";
import { InstructorGroupRow } from "./instructor-group-row";

const group: InstructorGroupBoardItemDto = {
  assignmentState: "OTHER",
  registeredInstructorCode: null,
  registeredInstructorName: null,
  registeredMe: false,
  courseCode: "EXE201",
  groupNo: "97",
  id: 5,
  ideaDescription: null,
  instructorCode: "ANTC4",
  instructorId: 9,
  instructorName: "Tran Cong An",
  isLock: false,
  memberCount: 4,
  members: [
    {
      className: null,
      email: null,
      fullName: "Minh Leader",
      major: null,
      role: "LEADER",
      studentCode: "SE1",
      studentId: 1,
    },
  ],
  mentorCode: null,
  mentorId: null,
  mentorName: null,
  name: "F-Spark",
  projectName: "Smart Garden",
  researchDomain: null,
  term: "FA26",
};

describe("InstructorGroupRow", () => {
  it("shows the group, its project, leader, supervisor and seats on two lines", () => {
    const onClick = vi.fn();
    render(<InstructorGroupRow group={group} onClick={onClick} />);

    const row = screen.getByRole("button", { name: "F-Spark, group 97" });
    expect(row).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Assigned")).toBeInTheDocument();
    expect(screen.getByText("EXE201")).toBeInTheDocument();
    expect(screen.getByText("Smart Garden · Minh Leader · Tran Cong An")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "4 of 6 members" })).toBeInTheDocument();

    fireEvent.keyDown(row, { key: "Enter" });
    expect(onClick).toHaveBeenCalledWith(5);
  });
});
