import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { GroupInstructorRegistrationDto } from "../../types/instructor-registration.types";
import { InstructorRegistrationCard } from "./instructor-registration-card";

const mocks = vi.hoisted(() => ({
  registration: null as GroupInstructorRegistrationDto | null,
  save: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("../../hooks", () => ({
  useInstructorRegistration: () => ({ data: { data: mocks.registration } }),
  useSaveInstructorRegistration: () => ({ isPending: false, mutateAsync: mocks.save }),
}));

const an = { fullName: "Tran Cong An", instructorCode: "AnTC4", instructorId: 2 };
const hoang = { fullName: "Pham Gia Hoang", instructorCode: "HoangPG", instructorId: 3 };

describe("InstructorRegistrationCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.save.mockResolvedValue({});
    mocks.registration = {
      canEdit: true,
      closesAt: "2026-12-31T16:59:00Z",
      fulfilled: false,
      instructors: [an, hoang],
      open: true,
      registered: null,
      registeredAt: null,
    };
  });

  it("lets the leader find and register one instructor", async () => {
    render(<InstructorRegistrationCard groupId={7} />);
    expect(screen.getByText(/until 31 Dec 2026, 23:59 \(Vietnam time\)/)).toBeInTheDocument();
    expect(screen.getByText(/does not guarantee/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Register an instructor" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "Register" })).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Search instructors"), { target: { value: "hoangpg" } });
    expect(within(dialog).queryByText("Tran Cong An")).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /Pham Gia Hoang/ }));

    mocks.save.mockRejectedValueOnce(new ApiError("Instructor registration is closed for EXE101", 409, null));
    fireEvent.click(within(dialog).getByRole("button", { name: "Register HoangPG" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("registration is closed");
    fireEvent.click(within(dialog).getByRole("button", { name: "Register HoangPG" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mocks.save).toHaveBeenLastCalledWith(3);
  });

  it("lets the leader cancel after confirming", async () => {
    mocks.registration = { ...mocks.registration!, registered: an };
    render(<InstructorRegistrationCard groupId={7} />);
    expect(screen.getByText("Tran Cong An (AnTC4)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel registration" }));
    expect(mocks.save).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel registration" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(null));
  });

  it("only shows the registration to other members and once it is closed", () => {
    mocks.registration = { ...mocks.registration!, canEdit: false, instructors: [], registered: an };
    const { rerender } = render(<InstructorRegistrationCard groupId={7} />);
    expect(screen.getByText("Tran Cong An (AnTC4)")).toBeInTheDocument();
    expect(screen.getByText(/Only the group leader can register/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    mocks.registration = { ...mocks.registration, closesAt: null, fulfilled: true, open: false };
    rerender(<InstructorRegistrationCard groupId={7} />);
    expect(screen.getByText("Registration closed")).toBeInTheDocument();
    expect(screen.queryByText(/Granted|Under consideration/)).not.toBeInTheDocument();
  });

  it("is hidden when registration is closed and the group registered nobody", () => {
    mocks.registration = { ...mocks.registration!, canEdit: false, closesAt: null, open: false };
    const { container } = render(<InstructorRegistrationCard groupId={7} />);
    expect(container).toBeEmptyDOMElement();
  });
});
