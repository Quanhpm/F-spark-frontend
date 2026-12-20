import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { GroupSummaryDto } from "../../types";
import { DiscoverGroupCard } from "./discover-group-card";

vi.mock("../../hooks", () => ({
  useRecruitmentRoles: () => ({
    data: {
      data: [
        { code: "BUSINESS_ANALYST", displayNameEn: "Business Analyst" },
        { code: "AI_ML_ENGINEER", displayNameEn: "AI Engineer" },
        { code: "DESIGNER", displayNameEn: "Designer" },
      ],
    },
  }),
}));

function group(overrides: Partial<GroupSummaryDto> = {}): GroupSummaryDto {
  return {
    courseCode: "EXE101",
    groupNo: "97",
    id: 7,
    isLock: false,
    leaderName: "Nguyen An",
    memberCount: 3,
    name: "Spark Team",
    recruitmentNeeds: [],
    term: "FA26",
    ...overrides,
  } as GroupSummaryDto;
}

describe("DiscoverGroupCard", () => {
  it("shows open spots, leader, members and the first two positions", () => {
    const onClick = vi.fn();
    render(
      <DiscoverGroupCard
        group={group({
          recruitmentNeeds: [
            { role: "BUSINESS_ANALYST", quantity: 1 },
            { role: "AI_ML_ENGINEER", quantity: 1 },
            { role: "DESIGNER", quantity: 1 },
          ] as GroupSummaryDto["recruitmentNeeds"],
        })}
        onClick={onClick}
      />,
    );

    expect(screen.getByText("Open · 3")).toBeInTheDocument();
    expect(screen.getByText("#97")).toBeInTheDocument();
    expect(screen.getByText("EXE101")).toBeInTheDocument();
    expect(screen.getByText("Nguyen An")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "3 of 6 members" })).toBeInTheDocument();
    expect(screen.getByText("Business Analyst, AI Engineer +1")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("button", { name: "Spark Team, group 97" }), {
      key: "Enter",
    });
    expect(onClick).toHaveBeenCalledWith(7);
  });

  it.each([
    [{ memberCount: 6 }, false, "Full"],
    [{ isLock: true }, false, "Closed"],
    [{}, true, "Requested"],
  ] as const)("labels %o (requested %s) as %s", (overrides, requested, label) => {
    render(
      <DiscoverGroupCard
        group={group(overrides)}
        onClick={vi.fn()}
        requested={requested}
      />,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
