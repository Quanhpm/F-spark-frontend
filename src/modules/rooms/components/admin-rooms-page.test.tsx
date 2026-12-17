import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RoomSlotDto } from "../types";
import { mondayOf } from "../utils/week";
import { AdminRoomsPage } from "./admin-rooms-page";

const mocks = vi.hoisted(() => ({
  calls: [] as Array<[string, unknown]>,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const weekStart = mondayOf(new Date());

function mutation(name: string) {
  return {
    isPending: false,
    mutateAsync: (variables: unknown) => {
      mocks.calls.push([name, variables]);
      return Promise.resolve({ data: { roomNumber: "305" } });
    },
  };
}

const availableSlot: RoomSlotDto = {
  bookedAt: null,
  bookedByEmail: null,
  bookedFor: null,
  endTime: "08:30:00",
  id: 41,
  note: null,
  past: false,
  roomId: 7,
  roomNumber: "201",
  slotDate: weekStart,
  startTime: "07:00:00",
  status: "AVAILABLE",
};

vi.mock("../hooks", () => ({
  useCreateRoom: () => mutation("createRoom"),
  useCreateRoomSlot: () => mutation("createSlot"),
  useDeleteRoomSlot: () => mutation("deleteSlot"),
  useRegenerateRoomWeek: () => mutation("regenerate"),
  useRoomSlotTemplate: () => ({
    data: { data: [{ endTime: "08:30:00", startTime: "07:00:00" }, { endTime: "10:15:00", startTime: "08:45:00" }] },
    isLoading: false,
  }),
  useRoomWeek: (_scope: string, roomId: number | null) => ({
    data: roomId === null ? undefined : { data: { roomId, roomNumber: "201", slots: [availableSlot], weekEnd: "", weekStart } },
    isError: false,
    isLoading: false,
  }),
  useRooms: () => ({
    data: {
      data: [
        { active: true, description: "Main hall", id: 7, roomNumber: "201", sortOrder: 1 },
        { active: false, description: null, id: 8, roomNumber: "Lab 3", sortOrder: 2 },
      ],
    },
    isError: false,
    isLoading: false,
  }),
  useSaveRoomSlotTemplate: () => mutation("saveTemplate"),
  useUpdateRoom: () => mutation("updateRoom"),
  useUpdateRoomSlot: () => mutation("updateSlot"),
}));

describe("AdminRoomsPage", () => {
  beforeEach(() => {
    mocks.calls = [];
  });

  it("creates a room from its number and turns a room on", async () => {
    render(<AdminRoomsPage />);

    fireEvent.change(screen.getByLabelText("Room number"), { target: { value: " 305 " } });
    fireEvent.click(screen.getByRole("button", { name: "Add room" }));
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));

    await waitFor(() =>
      expect(mocks.calls).toEqual([
        ["createRoom", { description: null, roomNumber: "305" }],
        ["updateRoom", { payload: { active: true, description: null, roomNumber: "Lab 3", sortOrder: 2 }, roomId: 8 }],
      ]),
    );
  });

  it("edits and saves the daily template", async () => {
    render(<AdminRoomsPage />);

    expect(screen.getByLabelText("Slot 1 start")).toHaveValue("07:00");
    fireEvent.change(screen.getByLabelText("Slot 2 end"), { target: { value: "10:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove slot 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));

    await waitFor(() => expect(mocks.calls).toEqual([["saveTemplate", [{ endTime: "10:30", startTime: "08:45" }]]]));
  });

  it("changes a slot's time and adds a slot to a day", async () => {
    render(<AdminRoomsPage />);

    fireEvent.click(screen.getByRole("button", { name: /07:00–08:30 available/ }));
    fireEvent.change(screen.getByLabelText("Start"), { target: { value: "07:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(mocks.calls).toEqual([["updateSlot", { payload: { endTime: "08:30", startTime: "07:30" }, slotId: 41 }]]));

    fireEvent.click(screen.getByRole("button", { name: `Add slot on ${weekStart}` }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Start"), { target: { value: "17:00" } });
    fireEvent.change(within(dialog).getByLabelText("End"), { target: { value: "18:00" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(mocks.calls[1]).toEqual(["createSlot", { endTime: "18:00", roomId: 7, slotDate: weekStart, startTime: "17:00" }]),
    );
  });
});
