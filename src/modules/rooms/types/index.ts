export type RoomSlotStatus = "AVAILABLE" | "BOOKED";

export type RoomDto = {
  active: boolean;
  description: string | null;
  id: number;
  roomNumber: string;
  sortOrder: number;
};

export type SaveRoomRequest = {
  active?: boolean;
  description?: string | null;
  roomNumber: string;
  sortOrder?: number;
};

/** Times are "HH:mm" or "HH:mm:ss". */
export type RoomTimeRange = {
  endTime: string;
  startTime: string;
};

export type RoomSlotDto = RoomTimeRange & {
  bookedAt: string | null;
  bookedByEmail: string | null;
  bookedFor: string | null;
  id: number;
  note: string | null;
  past: boolean;
  roomId: number;
  roomNumber: string;
  slotDate: string;
  status: RoomSlotStatus;
};

export type RoomWeekDto = {
  roomId: number;
  roomNumber: string;
  slots: RoomSlotDto[];
  weekEnd: string;
  weekStart: string;
};

export type BookRoomSlotRequest = {
  bookedFor?: string;
  note?: string;
};

/** Books every free slot of one room on one day that has not ended. */
export type BookRoomDayRequest = BookRoomSlotRequest & {
  date: string;
  roomId: number;
};

export type CreateRoomSlotRequest = RoomTimeRange & {
  roomId: number;
  slotDate: string;
};
