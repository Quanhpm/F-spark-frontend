import { apiDelete, apiGet, apiPatch, apiPost } from "@/shared/lib";
import type { ApiResponse } from "@/shared/types";

import type {
  AssignInstructorRequest,
  AssignMentorRequest,
  ClaimInstructorGroupVariables,
  InstructorAssignedGroupDetailDto,
  InstructorGroupBoardItemDto,
  InstructorGroupBoardQuery,
  InstructorGroupBoardResponseDto,
  InstructorGroupsQuery,
  InstructorGroupSummaryDto,
} from "../types/instructor-groups.types";

export function listInstructorGroupBoard(query: InstructorGroupBoardQuery = {}) {
  return apiGet<ApiResponse<InstructorGroupBoardResponseDto>>(
    "/api/instructor/groups/board",
    { query },
  );
}

/** A group that registered another instructor is claimed only with `confirmRegistration`. */
export function claimInstructorGroup({
  confirmRegistration,
  groupId,
}: ClaimInstructorGroupVariables) {
  return apiPost<ApiResponse<InstructorGroupBoardItemDto>>(
    `/api/instructor/groups/${groupId}/claim${confirmRegistration ? "?confirmRegistration=true" : ""}`,
  );
}

export function listInstructorGroups(query: InstructorGroupsQuery = {}) {
  return apiGet<ApiResponse<InstructorGroupSummaryDto[]>>(
    "/api/groups/instructor/me",
    { query },
  );
}

export function assignGroupInstructor(
  groupId: number,
  payload: AssignInstructorRequest,
) {
  return apiPatch<ApiResponse<InstructorAssignedGroupDetailDto>>(
    `/api/groups/${groupId}/instructor`,
    payload,
  );
}

export function assignGroupMentor(
  groupId: number,
  payload: AssignMentorRequest,
) {
  return apiPost<ApiResponse<InstructorAssignedGroupDetailDto>>(
    `/api/groups/${groupId}/mentors`,
    payload,
  );
}

export function unassignGroupInstructor(groupId: number) {
  return apiDelete<ApiResponse<InstructorAssignedGroupDetailDto>>(
    `/api/groups/${groupId}/instructor`,
  );
}

export function unassignGroupMentor(groupId: number, mentorAccountId: number) {
  return apiDelete<ApiResponse<InstructorAssignedGroupDetailDto>>(
    `/api/groups/${groupId}/mentors/${mentorAccountId}`,
  );
}
