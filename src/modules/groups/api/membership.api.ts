import { apiDelete, apiGet, apiPost, apiPut } from "@/shared/lib";
import type { ApiResponse, EmptyApiResponse, PageResponse } from "@/shared/types";

import type {
  GroupMoveRequestDto,
  GroupMoveShare,
  GroupMoveTargetDto,
  GroupMoveTargetsQuery,
  MembershipLockDto,
  MyGroupMoveRequestsDto,
  SaveMembershipLockRequest,
} from "../types/membership.types";

const REQUESTS = "/api/group-move-requests";

export function listMembershipLocks() {
  return apiGet<ApiResponse<MembershipLockDto[]>>("/api/admin/membership-locks");
}

export function saveMembershipLock(payload: SaveMembershipLockRequest) {
  return apiPut<ApiResponse<MembershipLockDto>>("/api/admin/membership-locks", payload);
}

export function setMembershipLockException(groupId: number, open: boolean) {
  return apiPut<EmptyApiResponse>(`/api/admin/groups/${groupId}/membership-lock-exception`, { open });
}

export function getMyMoveRequests() {
  return apiGet<ApiResponse<MyGroupMoveRequestsDto>>(`${REQUESTS}/me`);
}

export function listMoveTargets(query: GroupMoveTargetsQuery) {
  return apiGet<ApiResponse<PageResponse<GroupMoveTargetDto>>>(`${REQUESTS}/targets`, { query });
}

export function createMoveRequest(payload: { targetGroupId: number; reason: string }) {
  return apiPost<ApiResponse<GroupMoveRequestDto>>(REQUESTS, payload);
}

export function cancelMoveRequest(requestId: number) {
  return apiDelete<ApiResponse<GroupMoveRequestDto>>(`${REQUESTS}/${requestId}`);
}

export function listMoveRequestInbox() {
  return apiGet<ApiResponse<GroupMoveRequestDto[]>>(`${REQUESTS}/inbox`);
}

export function approveMoveRequest(requestId: number, shares: GroupMoveShare[]) {
  return apiPost<ApiResponse<GroupMoveRequestDto>>(`${REQUESTS}/${requestId}/approve`, { shares });
}

export function rejectMoveRequest(requestId: number, reason: string) {
  return apiPost<ApiResponse<GroupMoveRequestDto>>(`${REQUESTS}/${requestId}/reject`, { reason });
}
