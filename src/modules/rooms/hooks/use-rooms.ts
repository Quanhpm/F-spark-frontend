import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib";

import {
  bookRoomDay,
  bookRoomSlot,
  createRoom,
  createRoomSlot,
  deleteRoomSlot,
  getRoomSlotTemplate,
  getRooms,
  getRoomWeek,
  regenerateRoomWeek,
  releaseRoomSlot,
  saveRoomSlotTemplate,
  updateRoom,
  updateRoomSlot,
  type RoomScope,
} from "../api";
import type { BookRoomDayRequest, BookRoomSlotRequest, CreateRoomSlotRequest, RoomTimeRange, SaveRoomRequest } from "../types";

export function useRooms(scope: RoomScope) {
  return useQuery({
    queryFn: () => getRooms(scope),
    queryKey: queryKeys.rooms.list(scope),
  });
}

export function useRoomWeek(scope: RoomScope, roomId: number | null, weekStart: string) {
  return useQuery({
    enabled: roomId !== null,
    queryFn: () => {
      if (roomId === null) throw new Error("Room is required.");
      return getRoomWeek(scope, roomId, weekStart);
    },
    queryKey: queryKeys.rooms.week(scope, roomId ?? 0, weekStart),
  });
}

/** Every room change refreshes the room lists and the weeks on screen. */
function useInvalidateRooms() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all });
}

export function useBookRoomSlot() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: ({ slotId, payload }: { slotId: number; payload: BookRoomSlotRequest }) => bookRoomSlot(slotId, payload),
    onSettled: invalidate,
  });
}

export function useBookRoomDay() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (payload: BookRoomDayRequest) => bookRoomDay(payload),
    onSettled: invalidate,
  });
}

export function useReleaseRoomSlot() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (slotId: number) => releaseRoomSlot(slotId),
    onSettled: invalidate,
  });
}

export function useCreateRoom() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (payload: SaveRoomRequest) => createRoom(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateRoom() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: number; payload: SaveRoomRequest }) => updateRoom(roomId, payload),
    onSuccess: invalidate,
  });
}

export function useRoomSlotTemplate() {
  return useQuery({
    queryFn: getRoomSlotTemplate,
    queryKey: queryKeys.rooms.template(),
  });
}

export function useSaveRoomSlotTemplate() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (slots: RoomTimeRange[]) => saveRoomSlotTemplate(slots),
    onSuccess: invalidate,
  });
}

export function useCreateRoomSlot() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (payload: CreateRoomSlotRequest) => createRoomSlot(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateRoomSlot() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: ({ slotId, payload }: { slotId: number; payload: RoomTimeRange }) => updateRoomSlot(slotId, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteRoomSlot() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: (slotId: number) => deleteRoomSlot(slotId),
    onSuccess: invalidate,
  });
}

export function useRegenerateRoomWeek() {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: ({ roomId, weekStart }: { roomId: number; weekStart: string }) => regenerateRoomWeek(roomId, weekStart),
    onSuccess: invalidate,
  });
}
