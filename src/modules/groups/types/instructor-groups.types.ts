import type { GroupDetailDto, GroupMentorDto, GroupSummaryDto } from ".";
import type { PageResponse } from "@/shared/types";

export type InstructorGroupsQuery = {
  term?: string;
  courseCode?: string;
};

export type AssignInstructorRequest = {
  instructorId: number;
};

export type AssignGroupInstructorVariables = {
  groupId: number;
  payload: AssignInstructorRequest;
};

export type InstructorGroupAssignmentFilter =
  | "ALL"
  | "AVAILABLE"
  | "MINE"
  | "OTHER"
  /** Groups that registered the signed-in instructor, whoever supervises them. */
  | "REGISTERED_ME";

export type InstructorGroupAssignmentState = Exclude<
  InstructorGroupAssignmentFilter,
  "ALL" | "REGISTERED_ME"
>;

export type ClaimInstructorGroupVariables = {
  confirmRegistration: boolean;
  groupId: number;
};

export type InstructorGroupBoardQuery = {
  page?: number;
  size?: number;
  term?: string;
  courseCode?: string;
  search?: string;
  assignment?: InstructorGroupAssignmentFilter;
};

export type InstructorGroupBoardMemberDto = {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string | null;
  className: string | null;
  major: string | null;
  role: "LEADER" | "MEMBER" | null;
};

export type InstructorGroupBoardItemDto = {
  id: number;
  term: string;
  courseCode: string;
  groupNo: string;
  name: string;
  projectName: string | null;
  ideaDescription: string | null;
  researchDomain: string | null;
  isLock: boolean;
  memberCount: number;
  mentorId: number | null;
  mentorCode: string | null;
  mentorName: string | null;
  mentors?: GroupMentorDto[];
  instructorId: number | null;
  instructorCode: string | null;
  instructorName: string | null;
  assignmentState: InstructorGroupAssignmentState;
  /** The instructor the group would like; null when it registered nobody. */
  registeredInstructorCode: string | null;
  registeredInstructorName: string | null;
  registeredMe: boolean;
  members: InstructorGroupBoardMemberDto[];
};

export type InstructorGroupBoardSummaryDto = {
  totalGroups: number;
  availableGroups: number;
  myGroups: number;
  otherGroups: number;
  registeredGroups: number;
};

export type InstructorCourseGroupCountDto = InstructorGroupBoardSummaryDto & {
  courseCode: string;
  /** The instructor's quota set by the head of subject; null when the course has no limit. */
  maxGroups: number | null;
};

export type InstructorGroupBoardResponseDto = {
  summary: InstructorGroupBoardSummaryDto;
  courses: InstructorCourseGroupCountDto[];
  groups: PageResponse<InstructorGroupBoardItemDto>;
};

export type AssignMentorRequest = {
  mentorId: number;
};

export type AssignGroupMentorVariables = {
  groupId: number;
  payload: AssignMentorRequest;
};

export type UnassignGroupRoleVariables = {
  groupId: number;
  mentorAccountId?: number;
};

export type InstructorGroupSummaryDto = GroupSummaryDto;

export type InstructorAssignedGroupDetailDto = GroupDetailDto;
