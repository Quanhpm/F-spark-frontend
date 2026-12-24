import type { ISODateTimeString } from "@/shared/types";

export type InstructorOptionDto = {
  instructorId: number;
  instructorCode: string | null;
  fullName: string | null;
};

/** The instructor a group would like to grade its checkpoints; a wish, not an assignment. */
export type GroupInstructorRegistrationDto = {
  /** Whether groups may register now. */
  open: boolean;
  /** When registration closes by itself; null when closed or without a deadline. */
  closesAt: ISODateTimeString | null;
  /** The caller is the leader and registration is open. */
  canEdit: boolean;
  registered: InstructorOptionDto | null;
  registeredAt: ISODateTimeString | null;
  /** The registered instructor supervises the group. */
  fulfilled: boolean;
  /** Who can be chosen; empty when the caller cannot edit. */
  instructors: InstructorOptionDto[];
};
