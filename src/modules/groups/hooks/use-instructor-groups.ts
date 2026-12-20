import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { ApiError, queryKeys } from "@/shared/lib";
import type { ApiResponse } from "@/shared/types";

import {
  assignGroupInstructor,
  assignGroupMentor,
  claimInstructorGroup,
  listInstructorGroupBoard,
  listInstructorGroups,
  unassignGroupInstructor,
  unassignGroupMentor,
} from "../api";
import type { GroupDetailDto, GroupSummaryDto } from "../types";
import type {
  AssignGroupInstructorVariables,
  AssignGroupMentorVariables,
  InstructorGroupBoardQuery,
  InstructorGroupBoardResponseDto,
  InstructorGroupsQuery,
  UnassignGroupRoleVariables,
} from "../types/instructor-groups.types";

export const INSTRUCTOR_GROUP_BOARD_PAGE_SIZE = 20;

/** The instructor group board, loaded page after page as the list scrolls. */
export function useInstructorGroupBoard(
  query: Omit<InstructorGroupBoardQuery, "page"> = {},
  enabled = true,
) {
  const queryKey = queryKeys.groups.instructorBoard({ ...query, infinite: true });

  return useInfiniteQuery<
    ApiResponse<InstructorGroupBoardResponseDto>,
    Error,
    InfiniteData<ApiResponse<InstructorGroupBoardResponseDto>>,
    typeof queryKey,
    number
  >({
    enabled,
    getNextPageParam: (lastPage) =>
      lastPage.data.groups.hasNext ? lastPage.data.groups.page + 1 : undefined,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      listInstructorGroupBoard({
        ...query,
        page: pageParam,
        size: query.size ?? INSTRUCTOR_GROUP_BOARD_PAGE_SIZE,
      }),
    queryKey,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status < 500) return false;
      return failureCount < 1;
    },
  });
}

export function useClaimInstructorGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: claimInstructorGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}

export function useInstructorGroups(query: InstructorGroupsQuery = {}) {
  return useQuery({
    queryFn: () => listInstructorGroups(query),
    queryKey: queryKeys.groups.instructorMe(query),
  });
}

function patchGroupSummaryFromDetail(
  group: GroupSummaryDto,
  detail: GroupDetailDto,
): GroupSummaryDto {
  if (group.id !== detail.id) return group;

  return {
    ...group,
    instructorAccountId: detail.instructorAccountId,
    instructorCode: detail.instructorCode,
    instructorId: detail.instructorId,
    instructorName: detail.instructorName,
    mentorAccountId: detail.mentorAccountId,
    mentorCode: detail.mentor?.mentorCode ?? null,
    mentorId: detail.mentor?.id ?? null,
    mentorName: detail.mentor?.fullName ?? null,
    mentors: detail.mentors,
  };
}

function updateCachedGroupLists(
  queryClient: ReturnType<typeof useQueryClient>,
  detail: GroupDetailDto,
) {
  queryClient.setQueriesData<ApiResponse<GroupSummaryDto[]>>(
    { queryKey: queryKeys.groups.lists() },
    (current) => {
      if (!current?.data) return current;

      return {
        ...current,
        data: current.data.map((group) =>
          patchGroupSummaryFromDetail(group, detail),
        ),
      };
    },
  );
  queryClient.setQueriesData<ApiResponse<GroupSummaryDto[]>>(
    { queryKey: [...queryKeys.groups.all, "instructor", "me"] },
    (current) => {
      if (!current?.data) return current;

      return {
        ...current,
        data: current.data.map((group) =>
          patchGroupSummaryFromDetail(group, detail),
        ),
      };
    },
  );
}

export function useAssignGroupInstructor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, payload }: AssignGroupInstructorVariables) =>
      assignGroupInstructor(groupId, payload),
    onSuccess: (response, variables) => {
      updateCachedGroupLists(queryClient, response.data);
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.groups.detail(variables.groupId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.admin.all,
      });
    },
  });
}

export function useAssignGroupMentor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, payload }: AssignGroupMentorVariables) =>
      assignGroupMentor(groupId, payload),
    onSuccess: (response, variables) => {
      updateCachedGroupLists(queryClient, response.data);
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.groups.detail(variables.groupId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.admin.all,
      });
    },
  });
}

function invalidateAssignmentCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  groupId: number,
) {
  queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.groups.detail(groupId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.mentoring.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.grading.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.milestones.all });
}

export function useUnassignGroupInstructor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId }: UnassignGroupRoleVariables) =>
      unassignGroupInstructor(groupId),
    onSuccess: (response, variables) => {
      updateCachedGroupLists(queryClient, response.data);
      invalidateAssignmentCaches(queryClient, variables.groupId);
    },
  });
}

export function useUnassignGroupMentor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, mentorAccountId }: UnassignGroupRoleVariables) => {
      if (!mentorAccountId) throw new Error("Mentor account ID is required");
      return unassignGroupMentor(groupId, mentorAccountId);
    },
    onSuccess: (response, variables) => {
      updateCachedGroupLists(queryClient, response.data);
      invalidateAssignmentCaches(queryClient, variables.groupId);
    },
  });
}
