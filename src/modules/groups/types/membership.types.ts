import type { ISODateTimeString } from "@/shared/types";

/** Whether an admin locked who is in which group for a course of the open term. */
export type MembershipLockDto = {
  term: string;
  courseCode: string;
  locked: boolean;
  /** Active groups of the course. */
  groups: number;
  /** Active groups an admin left open while the course is locked. */
  exceptions: number;
  updatedAt: ISODateTimeString | null;
  updatedByEmail: string | null;
};

export type SaveMembershipLockRequest = {
  term: string;
  courseCode: string;
  locked: boolean;
};

export type GroupMoveRequestStatus = "PENDING" | "COMPLETED" | "REJECTED" | "CANCELED";

export type GroupMoveStepDto = {
  step: "SOURCE_INSTRUCTOR" | "TARGET_INSTRUCTOR" | "TARGET_LEADER";
  /** WAITING: it is this person's turn. LATER: somebody else has to approve first. */
  state: "APPROVED" | "WAITING" | "LATER";
  /** Null when the group has no instructor and the course no head of subject. */
  person: string | null;
  /** The head of subject stands in for a group without an instructor. */
  headOfSubject: boolean;
  approvedAt: ISODateTimeString | null;
};

export type GroupMoveGroupDto = {
  /** Null when the group was deleted since. */
  id: number | null;
  label: string;
  instructorName: string | null;
  memberCount: number | null;
};

export type GroupMoveGradedMilestoneDto = {
  milestoneId: number;
  title: string;
  groupScore: number;
  maxScore: number;
  suggestedPercent: number | null;
};

export type GroupMoveRequestDto = {
  id: number;
  term: string;
  courseCode: string;
  studentId: number;
  studentCode: string;
  studentName: string;
  studentEmail: string | null;
  /** Null when the student had no group. */
  source: GroupMoveGroupDto | null;
  target: GroupMoveGroupDto;
  reason: string;
  status: GroupMoveRequestStatus;
  steps: GroupMoveStepDto[];
  rejectedBy: string | null;
  rejectionReason: string | null;
  createdAt: ISODateTimeString;
  closedAt: ISODateTimeString | null;
  canRespond: boolean;
  /** What the new group's instructor has to enter a contribution share for; empty for everybody else. */
  gradedMilestones: GroupMoveGradedMilestoneDto[];
};

export type LockedCourseDto = {
  term: string;
  courseCode: string;
  currentGroupId: number | null;
};

export type MyGroupMoveRequestsDto = {
  lockedCourses: LockedCourseDto[];
  requests: GroupMoveRequestDto[];
};

export type GroupMoveTargetDto = {
  id: number;
  groupNo: string;
  name: string;
  projectName: string | null;
  leaderName: string;
  instructorName: string | null;
  memberCount: number;
  maxMembers: number;
};

export type GroupMoveTargetsQuery = {
  term: string;
  courseCode: string;
  search?: string;
  page?: number;
  size?: number;
};

export type GroupMoveShare = {
  milestoneId: number;
  contributionPercent: number;
};
