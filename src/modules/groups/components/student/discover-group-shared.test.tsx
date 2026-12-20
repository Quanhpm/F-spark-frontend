import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { GroupDetailDto } from "../../types";
import { JoinRequestPanel, getGroupAvailability } from "./discover-group-shared";

function detail(memberCount: number, overrides: Partial<GroupDetailDto> = {}) {
  return {
    courseCode: "EXE101",
    groupNo: "97",
    id: 7,
    isLock: false,
    members: Array.from({ length: memberCount }, (_, index) => ({ studentId: index })),
    name: "Spark Team",
    recruitmentNeeds: [],
    studentReadOnly: false,
    term: "FA26",
    ...overrides,
  } as unknown as GroupDetailDto;
}

describe("getGroupAvailability", () => {
  it("counts the seats left out of six", () => {
    expect(getGroupAvailability({ isLock: false, memberCount: 2 })).toEqual({
      kind: "open",
      openSpots: 4,
    });
    expect(getGroupAvailability({ isLock: false, memberCount: 6 })).toEqual({ kind: "full" });
    expect(getGroupAvailability({ isLock: true, memberCount: 1 })).toEqual({ kind: "closed" });
  });
});

describe("JoinRequestPanel", () => {
  it("sends the request with the optional message", async () => {
    const onRequestJoin = vi.fn().mockResolvedValue(undefined);
    render(<JoinRequestPanel group={detail(3)} onRequestJoin={onRequestJoin} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Message to the leader" }), {
      target: { value: "  I can do the pitch deck  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Request to join" }));

    await waitFor(() =>
      expect(onRequestJoin).toHaveBeenCalledWith(
        expect.objectContaining({ id: 7, memberCount: 3 }),
        "I can do the pitch deck",
      ),
    );
  });

  it("explains why a full group cannot be joined", () => {
    render(<JoinRequestPanel group={detail(6)} onRequestJoin={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Request to join" })).not.toBeInTheDocument();
    expect(screen.getByText(/already has 6 members/)).toBeInTheDocument();
  });

  it("offers to cancel a pending request", async () => {
    const onCancelRequest = vi.fn().mockResolvedValue(undefined);
    const pending = { id: 17, groupId: 7 } as never;
    render(
      <JoinRequestPanel
        group={detail(3)}
        onCancelRequest={onCancelRequest}
        onRequestJoin={vi.fn()}
        pendingRequest={pending}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    await waitFor(() => expect(onCancelRequest).toHaveBeenCalledWith(pending));
  });
});
