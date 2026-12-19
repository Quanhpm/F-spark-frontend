import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import type { RoomSlotDto } from "../types";
import { mondayOf } from "../utils/week";
import { StaffRoomsPage } from "./staff-rooms-page";

const mocks = vi.hoisted(() => ({
  booked: [] as Array<{ slotId: number; payload: { bookedFor?: string; note?: string } }>,
  bookedDays: [] as Array<{ bookedFor?: string; date: string; note?: string; roomId: number }>,
  bookDayError: null as unknown,
  bookError: null as unknown,
  released: [] as number[],
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

const weekStart = mondayOf(new Date());
function plusDays(days: number) {
  const [y, m, d] = weekStart.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
const nextMonday = plusDays(7);
const sunday = plusDays(6);
const dayLabel = (iso: string) => iso.split("-").reverse().join("/");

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
  slot({ endTime: "12:00:00", id: 4, slotDate: sunday, startTime: "07:00:00" }),
  slot({ endTime: "17:00:00", id: 5, slotDate: sunday, startTime: "13:00:00" }),
];

vi.mock("../hooks", () => ({
  useBookRoomDay: () => ({
    isPending: false,
    mutateAsync: (payload: { bookedFor?: string; date: string; note?: string; roomId: number }) => {
      if (mocks.bookDayError) return Promise.reject(mocks.bookDayError);
      mocks.bookedDays.push(payload);
      const booked = slots.filter((item) => item.slotDate === payload.date && item.status === "AVAILABLE" && !item.past);
      return Promise.resolve({ data: booked });
    },
  }),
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
    mocks.bookedDays = [];
    mocks.released = [];
    mocks.bookError = null;
    mocks.bookDayError = null;
    mocks.toastError.mockReset();
    mocks.toastSuccess.mockReset();
  });

  it("shows available and booked slots; past available slots cannot be picked", () => {
    render(<StaffRoomsPage />);

    expect(screen.getByRole("combobox", { name: "Room" })).toHaveDisplayValue("Room 201");
    expect(screen.getByRole("table", { name: "Week timetable" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /07:00–08:30 available/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /08:45–10:15 available/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /10:30–12:00 booked/ })).toHaveTextContent("Group 12");
  });

  it("counts the week's available, booked and past slots", () => {
    render(<StaffRoomsPage />);

    const summary = screen.getByRole("group", { name: "Week summary" });
    for (const [label, count] of [["Available", "3"], ["Booked", "1"], ["Past", "1"]]) {
      expect(within(summary).getByText(label).nextElementSibling).toHaveTextContent(count);
    }
  });

  it("confirms a booking with who it is for and a note", async () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /08:45–10:15 available/ }));
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: " Group 3 " } });
    fireEvent.change(screen.getByLabelText("Note (optional)"), { target: { value: "Demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    await waitFor(() => expect(mocks.booked).toEqual([{ payload: { bookedFor: "Group 3", note: "Demo" }, slotId: 2 }]));
    expect(mocks.toastSuccess).toHaveBeenCalled();
  });

  it("asks who the room is booked for before booking", () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /08:45–10:15 available/ }));
    expect(screen.getByLabelText(/Booked for/)).toBeRequired();
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(screen.getByText("Enter who the room is booked for.")).toBeInTheDocument();
    expect(mocks.booked).toEqual([]);
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: "Group 3" } });
    expect(screen.queryByText("Enter who the room is booked for.")).not.toBeInTheDocument();
  });

  it("says so when someone else booked the slot first", async () => {
    mocks.bookError = new ApiError("This slot has just been booked by someone else", 409);
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /08:45–10:15 available/ }));
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: "Group 3" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith("This slot has just been booked by someone else."));
    expect(screen.queryByRole("button", { name: "Confirm booking" })).not.toBeInTheDocument();
  });

  it("shows who booked a slot and releases it after confirming", async () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /10:30–12:00 booked/ }));
    const details = screen.getByRole("dialog");
    expect(within(details).getByText("Pitching")).toBeInTheDocument();
    expect(within(details).getByText(/staff@fpt.edu.vn/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Release booking" }));
    fireEvent.click(screen.getByRole("button", { name: "Release booking" }));

    await waitFor(() => expect(mocks.released).toEqual([3]));
  });

  it("shows the week from Monday to Sunday", () => {
    render(<StaffRoomsPage />);

    const headers = screen.getAllByRole("columnheader").map((header) => header.getAttribute("aria-label"));
    expect(headers.filter(Boolean).map((label) => label?.split(" ")[0])).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(screen.getByRole("button", { name: /Sun 13:00–17:00 available/ })).toBeEnabled();
  });

  it("books every free slot of a day at once", async () => {
    render(<StaffRoomsPage />);

    // Monday has one free slot left (one is past, one booked); days without free slots have no button.
    expect(screen.queryByRole("button", { name: `Book all free slots on ${dayLabel(plusDays(1))}` })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: `Book all free slots on ${dayLabel(sunday)}` }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Book whole day")).toBeInTheDocument();
    expect(within(within(dialog).getByRole("list", { name: "Slots to book" })).getAllByRole("listitem").map((item) => item.textContent))
      .toEqual(["07:00–12:00", "13:00–17:00"]);
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: " Workshop " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Book 2 slots" }));

    await waitFor(() => expect(mocks.bookedDays).toEqual([{ bookedFor: "Workshop", date: sunday, roomId: 7 }]));
    expect(mocks.toastSuccess).toHaveBeenCalledWith(`Room 201 · ${dayLabel(sunday)}: 2 slots booked.`);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("only offers the free slots of a partly booked day", () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: `Book all free slots on ${dayLabel(weekStart)}` }));
    expect(within(screen.getByRole("list", { name: "Slots to book" })).getAllByRole("listitem").map((item) => item.textContent))
      .toEqual(["08:45–10:15"]);
    expect(screen.getByRole("button", { name: "Book 1 slot" })).toBeInTheDocument();
  });

  it("says so when the day's slots were taken first", async () => {
    mocks.bookDayError = new ApiError("No free slots left on this day", 409);
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: `Book all free slots on ${dayLabel(sunday)}` }));
    fireEvent.change(screen.getByLabelText(/Booked for/), { target: { value: "Workshop" } });
    fireEvent.click(screen.getByRole("button", { name: "Book 2 slots" }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith("No free slots are left on this day. The timetable has been refreshed."),
    );
  });

  it("moves to the next week", () => {
    render(<StaffRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.queryByRole("button", { name: /08:45–10:15/ })).not.toBeInTheDocument();
    expect(screen.getByText("No slots this week.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "This week" })).toBeInTheDocument();
    expect(nextMonday).not.toBe(weekStart);
  });

  describe("on a phone", () => {
    beforeEach(() => {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: vi.fn(() => ({ addEventListener: vi.fn(), matches: true, removeEventListener: vi.fn() })),
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(window, "matchMedia");
    });

    it("shows one day at a time, starting on Monday's slots for this week", () => {
      render(<StaffRoomsPage />);

      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      const days = screen.getByRole("group", { name: "Day" });
      expect(within(days).getAllByRole("button")).toHaveLength(7);
      fireEvent.click(within(days).getByRole("button", { name: /Mon/ }));
      expect(screen.getByRole("button", { name: /08:45–10:15 available/ })).toHaveTextContent("+ Book");
      fireEvent.click(within(days).getByRole("button", { name: /Tue/ }));
      expect(screen.getByText("No slots on this day.")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Book all free slots/ })).not.toBeInTheDocument();
      fireEvent.click(within(days).getByRole("button", { name: /Sun/ }));
      expect(screen.getByRole("button", { name: `Book all free slots on ${dayLabel(sunday)}` })).toBeInTheDocument();
    });
  });
});
