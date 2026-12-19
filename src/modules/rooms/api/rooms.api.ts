import { apiDelete, apiGet, apiPost, apiPut } from "@/shared/lib";
import type { ApiResponse } from "@/shared/types";

import type {
  BookRoomDayRequest,
  BookRoomSlotRequest,
  CreateRoomSlotRequest,
  RoomDto,
  RoomSlotDto,
  RoomTimeRange,
  RoomWeekDto,
  SaveRoomRequest,
} from "../types";

export type RoomScope = "staff" | "admin";

function weekQuery(roomId: number, weekStart: string) {
  return `roomId=${roomId}&weekStart=${encodeURIComponent(weekStart)}`;
}

export function getRooms(scope: RoomScope) {
  return apiGet<ApiResponse<RoomDto[]>>(`/api/${scope}/rooms`);
}

export function getRoomWeek(scope: RoomScope, roomId: number, weekStart: string) {
  return apiGet<ApiResponse<RoomWeekDto>>(`/api/${scope}/room-slots?${weekQuery(roomId, weekStart)}`);
}

export function bookRoomSlot(slotId: number, payload: BookRoomSlotRequest) {
  return apiPost<ApiResponse<RoomSlotDto>>(`/api/staff/room-slots/${slotId}/book`, payload);
}

export function bookRoomDay(payload: BookRoomDayRequest) {
  return apiPost<ApiResponse<RoomSlotDto[]>>("/api/staff/room-slots/book-day", payload);
}

export function releaseRoomSlot(slotId: number) {
  return apiPost<ApiResponse<RoomSlotDto>>(`/api/staff/room-slots/${slotId}/release`);
}

export function createRoom(payload: SaveRoomRequest) {
  return apiPost<ApiResponse<RoomDto>>("/api/admin/rooms", payload);
}

export function updateRoom(roomId: number, payload: SaveRoomRequest) {
  return apiPut<ApiResponse<RoomDto>>(`/api/admin/rooms/${roomId}`, payload);
}

export function getRoomSlotTemplate() {
  return apiGet<ApiResponse<RoomTimeRange[]>>("/api/admin/room-slot-template");
}

export function saveRoomSlotTemplate(slots: RoomTimeRange[]) {
  return apiPut<ApiResponse<RoomTimeRange[]>>("/api/admin/room-slot-template", { slots });
}

export function createRoomSlot(payload: CreateRoomSlotRequest) {
  return apiPost<ApiResponse<RoomSlotDto>>("/api/admin/room-slots", payload);
}

export function updateRoomSlot(slotId: number, payload: RoomTimeRange) {
  return apiPut<ApiResponse<RoomSlotDto>>(`/api/admin/room-slots/${slotId}`, payload);
}

export function deleteRoomSlot(slotId: number) {
  return apiDelete<ApiResponse<null>>(`/api/admin/room-slots/${slotId}`);
}

export function regenerateRoomWeek(roomId: number, weekStart: string) {
  return apiPost<ApiResponse<RoomWeekDto>>(`/api/admin/room-slots/regenerate?${weekQuery(roomId, weekStart)}`);
}
