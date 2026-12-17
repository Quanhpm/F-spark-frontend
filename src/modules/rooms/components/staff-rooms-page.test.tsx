import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { RoomSlotDto } from "../types";
import { mondayOf } from "../utils/week";
import { StaffRoomsPage } from "./staff-rooms-page";

const mocks = vi.hoisted(() => ({
  booked: [] as Array<{ slotId: number; payload: { bookedFor?: string; note?: string } }>,
  bookError: null as unknown,
  released: [] as number[],
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

const weekStart = mondayOf(new Date());
const nextMonday = (() => {
  const [y, m, d] = weekStart.split("-").map(Number);
  const date = new Date(y, m - 1, d + 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
})();

function slot(overrides: Partial<RoomSlotDto>): RoomSlotDto {
  return {
    bookedAt: null,
    bookedByEmail: null,
    bookedFor: null,
    endTime: "08:30:00",
    id: 1,
    note: null,
    past: false,
    roomId: 7,
    roomNumber: "201",
    slotDate: weekStart,
    startTime: "07:00:00",
    status: "AVAILABLE",
    ...overrides,
  };
}

const slots: RoomSlotDto[] = [
  slot({ id: 1, past: true }),
  slot({ endTime: "10:15:00", id: 2, startTime: "08:45:00" }),
  slot({
    bookedAt: "2026-12-17T03:00:00Z",
    bookedByEmail: "staff@fpt.edu.vn",
    bookedFor: "Group 12",
    endTime: "12:00:00",
    id: 3,
    note: "Pitching",
    startTime: "10:30:00",
    status: "BOOKED",
  }),
];

vi.mock("../hooks", () => ({
  useBookRoomSlot: () => ({
    isPending: false,
    mutateAsync: (variables: { slotId: number; payload: { bookedFor?: string; note?: string } }) => {
      if (mocks.bookError) return Promise.reject(mocks.bookError);
      mocks.booked.push(variables);
      return Promise.resolve({ data: {} });
    },
  }),
  useReleaseRoomSlot: () => ({
    isPending: false,
    mutateAsync: (slotId: number) => {
      mocks.released.push(slotId);
      return Promise.resolve({ data: {} });
    },
  }),
  useRoomWeek: (_scope: string, roomId: number | null, week: string) => ({
    data: roomId === null ? undefined : { data: { roomId, roomNumber: "201", slots: week === weekStart ? slots : [], weekEnd: "", weekStart: week } },
    isError: false,
    isLoading: false,
  }),
  useRooms: () => ({
    data: { data: [{ active: true, description: null, id: 7, roomNumber: "201", sortOrder: 1 }] },
    isError: false,
    isLoading: false,
  }),
}));

describe("StaffRoomsPage", () => {
  beforeEach(() => {
    mocks.booked = [];
    mocks.released = [];
    mocks.bookError = null;
    mocks.toastError.mockReset();
    mocks.toastSuccess.mockReset();
  });

  it("shows available and booked slots; past available slots cannot be picked", () => {
    render(<StaffRoomsPage />);

    expect(screen.getByLabelText("Room")).toHaveValue("7");
    expect(screen.getByRole("button", { name: /07:00–08:30 available/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /08:45–10:15 available/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /10:30–12:00 booked/ })).toHaveTextContent("Group 12");
  });

  it("confirms a booking with who it is for and a note", async () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /08:45–10:15 available/ }));
    fireEvent.change(screen.getByLabelText("Booked for (optional)"), { target: { value: " Group 3 " } });
    fireEvent.change(screen.getByLabelText("Note (optional)"), { target: { value: "Demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    await waitFor(() => expect(mocks.booked).toEqual([{ payload: { bookedFor: "Group 3", note: "Demo" }, slotId: 2 }]));
    expect(mocks.toastSuccess).toHaveBeenCalled();
  });

  it("says so when someone else booked the slot first", async () => {
    mocks.bookError = new ApiError("This slot has just been booked by someone else", 409);
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /08:45–10:15 available/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith("This slot has just been booked by someone else."));
    expect(screen.queryByRole("button", { name: "Confirm booking" })).not.toBeInTheDocument();
  });

  it("shows who booked a slot and releases it after confirming", async () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /10:30–12:00 booked/ }));
    expect(screen.getByText("Pitching")).toBeInTheDocument();
    expect(screen.getByText(/staff@fpt.edu.vn/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Release booking" }));
    fireEvent.click(screen.getByRole("button", { name: "Release booking" }));

    await waitFor(() => expect(mocks.released).toEqual([3]));
  });

  it("moves to the next week", () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.queryByRole("button", { name: /08:45–10:15/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("No slots").length).toBe(6);
    expect(screen.getByRole("button", { name: "This week" })).toBeInTheDocument();
    expect(nextMonday).not.toBe(weekStart);
  });
});
