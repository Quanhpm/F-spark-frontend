import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaskDetailPanel } from "./task-detail-panel";

const mocks = vi.hoisted(() => ({
  deleteChecklistItem: vi.fn(),
  deleteComment: vi.fn(),
  email: "leader@example.com",
}));

vi.mock("@/modules/auth", () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ session: { user: { email: mocks.email } } }),
}));

vi.mock("../hooks", () => ({
  useGroupDetails: () => ({
    data: {
      data: {
        leader: { email: "leader@example.com" },
        members: [
          { email: "leader@example.com", fullName: "Leader One", role: "LEADER", studentId: 1 },
          { email: "assignee@example.com", fullName: "Assignee Two", role: "MEMBER", studentId: 2 },
          { email: "other@example.com", fullName: "Other Three", role: "MEMBER", studentId: 3 },
        ],
        term: "FA26",
      },
    },
  }),
  useTask: () => ({
    data: {
      data: {
        assignees: [
          { email: "assignee@example.com", fullName: "Assignee Two", studentCode: "SE2", studentId: 2 },
        ],
        checklistCompletedCount: 0,
        checklistCount: 1,
        checklistItems: [
          {
            completed: false,
            createdAt: "2026-10-20T01:00:00Z",
            id: 11,
            position: 0,
            title: "Prepare demo",
          },
        ],
        checklistProgressPercent: 0,
        description: "Task description",
        dueAt: null,
        id: 5,
        priority: "MEDIUM",
        title: "Demo task",
        version: 1,
      },
    },
    error: null,
    isLoading: false,
  }),
  useTaskActivities: () => ({
    data: { data: { content: [], page: 0, totalPages: 0 } },
  }),
  useTaskComments: () => ({
    data: {
      data: {
        content: [
          {
            authorAccountId: 7,
            authorEmail: "student@example.com",
            authorFullName: "Student One",
            authorRole: "STUDENT",
            content: "This comment should be removed.",
            createdAt: "2026-10-20T01:00:00Z",
            editedAt: null,
            id: 22,
            updatedAt: "2026-10-20T01:00:00Z",
          },
        ],
        page: 0,
        totalPages: 1,
      },
    },
  }),
}));

vi.mock("../hooks/use-task-mutations", () => ({
  useAddChecklistItem: () => ({ isPending: false, mutate: vi.fn() }),
  useAddTaskComment: () => ({ isPending: false, mutate: vi.fn() }),
  useArchiveTask: () => ({ isPending: false, mutate: vi.fn() }),
  useDeleteChecklistItem: () => ({
    isPending: false,
    mutateAsync: mocks.deleteChecklistItem,
  }),
  useDeleteTaskComment: () => ({
    isPending: false,
    mutateAsync: mocks.deleteComment,
  }),
  useReplaceTaskAssignees: () => ({ isPending: false, mutate: vi.fn() }),
  useUpdateChecklistItem: () => ({ isPending: false, mutate: vi.fn() }),
  useUpdateTask: () => ({ isPending: false, mutate: vi.fn() }),
}));

describe("TaskDetailPanel destructive actions", () => {
  beforeEach(() => {
    mocks.email = "leader@example.com";
    mocks.deleteChecklistItem.mockReset();
    mocks.deleteChecklistItem.mockResolvedValue(undefined);
    mocks.deleteComment.mockReset();
    mocks.deleteComment.mockResolvedValue(undefined);
  });

  it("confirms before deleting a checklist item", async () => {
    render(<TaskDetailPanel groupId={1} onClose={vi.fn()} taskId={5} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete checklist item: Prepare demo",
      }),
    );

    expect(mocks.deleteChecklistItem).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Delete checklist item?" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Delete checklist item" }),
    );

    await waitFor(() => expect(mocks.deleteChecklistItem).toHaveBeenCalledWith(11));
  });

  it("confirms before deleting a task comment", async () => {
    render(<TaskDetailPanel groupId={1} onClose={vi.fn()} taskId={5} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(mocks.deleteComment).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Delete comment?" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("This comment should be removed."),
    ).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Delete comment" }));

    await waitFor(() => expect(mocks.deleteComment).toHaveBeenCalledWith(22));
  });
});

describe("TaskDetailPanel editing rights", () => {
  const open = (email: string, readOnly = false) => {
    mocks.email = email;
    render(
      <TaskDetailPanel groupId={1} onClose={vi.fn()} readOnly={readOnly} taskId={5} />,
    );
  };
  const archive = () => screen.queryByRole("button", { name: "Archive" });
  const priority = () => screen.getByDisplayValue("Medium");
  const assignee = () => screen.getByRole("button", { name: "Other Three" });
  const checkbox = () => screen.getByRole("checkbox", { name: "Prepare demo" });
  const addItem = () =>
    screen.queryByRole("button", { name: "Add checklist item" });

  it("lets the leader edit everything", () => {
    open("leader@example.com");

    expect(archive()).toBeInTheDocument();
    expect(priority()).toBeEnabled();
    expect(assignee()).toBeEnabled();
    expect(checkbox()).toBeEnabled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Task description"));
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeInTheDocument();
  });

  it("leaves an assignee the checklist and comments only", () => {
    open("assignee@example.com");

    expect(archive()).not.toBeInTheDocument();
    expect(priority()).toBeDisabled();
    expect(assignee()).toBeDisabled();
    expect(checkbox()).toBeEnabled();
    expect(addItem()).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Write a comment...")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "You can update its checklist",
    );
    fireEvent.click(screen.getByText("Task description"));
    expect(screen.queryByRole("button", { name: "Save Changes" })).not.toBeInTheDocument();
  });

  it("leaves other members comments only", () => {
    open("other@example.com");

    expect(archive()).not.toBeInTheDocument();
    expect(priority()).toBeDisabled();
    expect(checkbox()).toBeDisabled();
    expect(addItem()).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Write a comment...")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("You can still comment");
  });

  it("stays read-only for the leader in an ended term", () => {
    open("leader@example.com", true);

    expect(archive()).not.toBeInTheDocument();
    expect(priority()).toBeDisabled();
    expect(checkbox()).toBeDisabled();
    expect(screen.queryByPlaceholderText("Write a comment...")).not.toBeInTheDocument();
  });
});
