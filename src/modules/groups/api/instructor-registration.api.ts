import { apiDelete, apiGet, apiPut } from "@/shared/lib";
import type { ApiResponse } from "@/shared/types";

import type { GroupInstructorRegistrationDto } from "../types/instructor-registration.types";

const path = (groupId: number) => `/api/groups/${groupId}/instructor-registration`;

export function getInstructorRegistration(groupId: number) {
  return apiGet<ApiResponse<GroupInstructorRegistrationDto>>(path(groupId));
}

export function registerInstructor(groupId: number, instructorId: number) {
  return apiPut<ApiResponse<GroupInstructorRegistrationDto>>(path(groupId), { instructorId });
}

export function cancelInstructorRegistration(groupId: number) {
  return apiDelete<ApiResponse<GroupInstructorRegistrationDto>>(path(groupId));
}
