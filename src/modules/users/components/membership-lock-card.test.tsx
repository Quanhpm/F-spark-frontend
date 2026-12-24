import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MembershipLockCard } from "./membership-lock-card";

const mocks = vi.hoisted(() => ({ locks: [] as unknown[], save: vi.fn() }));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/modules/groups", () => ({
  useMembershipLocks: () => ({ data: { data: mocks.locks }, isError: false }),
  useSaveMembershipLock: () => ({ mutateAsync: mocks.save }),
}));

describe("MembershipLockCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.save.mockResolvedValue({});
    mocks.locks = [
      { courseCode: "EXE101", exceptions: 0, groups: 101, locked: false, term: "FA26", updatedAt: null, updatedByEmail: null },
      { courseCode: "EXE201", exceptions: 2, groups: 1, locked: true, term: "FA26", updatedAt: "2026-12-24T01:00:00Z", updatedByEmail: "admin@fpt.edu.vn" },
    ];
  });

  it("locks one course after saying how many groups it affects", async () => {
    render(<MembershipLockCard />);
    fireEvent.click(screen.getByRole("button", { name: "Lock EXE101" }));
    expect(mocks.save).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("101 groups");
    fireEvent.click(within(dialog).getByRole("button", { name: "Lock groups" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ courseCode: "EXE101", locked: true, term: "FA26" }));
  });

  it("shows the exceptions of a locked course and unlocks it", async () => {
    render(<MembershipLockCard />);
    expect(within(screen.getByRole("region", { name: "EXE201" })).getByText("1 group · 2 left open")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Unlock EXE201" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Unlock groups" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ courseCode: "EXE201", locked: false, term: "FA26" }));
  });

  it("is hidden while no term is open", () => {
    mocks.locks = [];
    const { container } = render(<MembershipLockCard />);
    expect(container).toBeEmptyDOMElement();
  });
});
