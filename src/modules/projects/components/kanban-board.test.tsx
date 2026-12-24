import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { KanbanBoard } from "./kanban-board";

const mocks = vi.hoisted(() => ({
  boards: [] as { archivedAt: null; defaultBoard: boolean; id: number; name: string }[],
  createBoard: vi.fn(),
  createBoardAsync: vi.fn(),
  email: "leader@example.com",
  readOnly: false,
}));

vi.mock("@/modules/auth", () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ session: { user: { email: mocks.email } } }),
}));

vi.mock("../hooks", () => ({
  useCreateTaskBoard: () => ({
    isPending: false,
    mutate: mocks.createBoard,
    mutateAsync: mocks.createBoardAsync,
  }),
  useGroupBoard: () => ({
    data: { data: { activeTaskCount: 0, columns: [], overdueTaskCount: 0 } },
    error: null,
    isLoading: false,
  }),
  useGroupDetails: () => ({
    data: {
      data: {
        courseCode: "EXE101",
        leader: { email: "leader@example.com" },
        members: [
          { email: "leader@example.com", fullName: "Leader", role: "LEADER", studentId: 1 },
          { email: "member@example.com", fullName: "Member", role: "MEMBER", studentId: 2 },
        ],
        studentReadOnly: mocks.readOnly,
        term: "FA26",
      },
    },
    error: null,
    isLoading: false,
  }),
  useTaskBoards: () => ({
    data: { data: mocks.boards },
    error: null,
    isLoading: false,
  }),
}));

vi.mock("../hooks/use-task-mutations", () => ({
  useCreateTask: () => ({ isPending: false, mutate: vi.fn() }),
  useReorderTask: () => ({ isPending: false, mutate: vi.fn() }),
}));

const board = (id: number, name: string, defaultBoard = false) => ({
  archivedAt: null,
  defaultBoard,
  id,
  name,
});

describe("KanbanBoard creation rights", () => {
  beforeEach(() => {
    mocks.boards = [board(1, "Default", true)];
    mocks.createBoard.mockReset();
    mocks.createBoardAsync.mockReset();
    mocks.createBoardAsync.mockResolvedValue({ data: board(9, "Checkpoint 2") });
    mocks.email = "leader@example.com";
    mocks.readOnly = false;
  });

  it("creates the first checkpoint once when the leader opens the page", () => {
    const { rerender } = render(<KanbanBoard groupId={7} />);
    rerender(<KanbanBoard groupId={7} />);

    expect(mocks.createBoard).toHaveBeenCalledTimes(1);
    expect(mocks.createBoard.mock.calls[0][0]).toEqual({
      groupId: 7,
      payload: { name: "Checkpoint 1" },
    });
    expect(screen.getByTitle("Add board")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("lets the leader create another checkpoint by clicking it", () => {
    render(<KanbanBoard groupId={7} />);

    fireEvent.click(screen.getByRole("button", { name: "Checkpoint 2" }));

    expect(mocks.createBoardAsync).toHaveBeenCalledWith({
      groupId: 7,
      payload: { name: "Checkpoint 2" },
    });
  });

  it("tells a member to wait instead of creating a board", () => {
    mocks.email = "member@example.com";
    render(<KanbanBoard groupId={7} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Checkpoint 1 has not been opened yet.",
    );
    expect(screen.queryByTitle("Add board")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Checkpoint 3" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Checkpoint 3 has not been opened yet.",
    );
    expect(mocks.createBoard).not.toHaveBeenCalled();
    expect(mocks.createBoardAsync).not.toHaveBeenCalled();
  });

  it("clears the member's notice after opening an existing board", () => {
    mocks.email = "member@example.com";
    mocks.boards = [board(1, "Default", true), board(2, "Checkpoint 1")];
    render(<KanbanBoard groupId={7} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Checkpoint 2" }));
    expect(screen.getByRole("status")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Checkpoint 1" }));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("offers task creation to the leader only", () => {
    const { unmount } = render(<KanbanBoard groupId={7} />);
    expect(screen.getByRole("button", { name: "New Task" })).toBeInTheDocument();
    expect(screen.getByTitle("Add task to To Do")).toBeInTheDocument();
    expect(screen.getAllByText("+ Create a task")).toHaveLength(5);
    unmount();

    mocks.email = "member@example.com";
    render(<KanbanBoard groupId={7} />);
    expect(screen.queryByRole("button", { name: "New Task" })).not.toBeInTheDocument();
    expect(screen.queryByTitle("Add task to To Do")).not.toBeInTheDocument();
    expect(screen.queryByText("+ Create a task")).not.toBeInTheDocument();
    expect(screen.getAllByText("No tasks in stage")).toHaveLength(5);
  });

  it("creates nothing in an ended term", () => {
    mocks.readOnly = true;
    render(<KanbanBoard groupId={7} />);

    expect(mocks.createBoard).not.toHaveBeenCalled();
    expect(screen.getByText(/Term FA26 has ended/)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
