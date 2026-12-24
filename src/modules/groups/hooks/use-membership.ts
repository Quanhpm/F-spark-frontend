import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib";
import type { ApiResponse, PageResponse } from "@/shared/types";

import {
  approveMoveRequest,
  cancelMoveRequest,
  createMoveRequest,
  getMyMoveRequests,
  listMembershipLocks,
  listMoveRequestInbox,
  listMoveTargets,
  rejectMoveRequest,
  saveMembershipLock,
  setMembershipLockException,
} from "../api";
import type { GroupMoveShare, GroupMoveTargetDto, GroupMoveTargetsQuery } from "../types/membership.types";

const MOVE_TARGETS_PAGE_SIZE = 20;

export function useMembershipLocks() {
  return useQuery({
    queryFn: listMembershipLocks,
    queryKey: queryKeys.groups.membershipLocks(),
  });
}

/** Locks and exceptions change every list of groups. */
function useGroupsMutation<Variables, Result>(mutationFn: (variables: Variables) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Even when it fails: the request may have been answered, or the lock changed, meanwhile.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.groups.all }),
  });
}

export function useSaveMembershipLock() {
  return useGroupsMutation(saveMembershipLock);
}

export function useSetMembershipLockException() {
  return useGroupsMutation(({ groupId, open }: { groupId: number; open: boolean }) =>
    setMembershipLockException(groupId, open));
}

export function useMyMoveRequests() {
  return useQuery({
    queryFn: getMyMoveRequests,
    queryKey: queryKeys.groups.myMoveRequests(),
    refetchOnWindowFocus: true,
  });
}

export function useMoveTargets(query: Omit<GroupMoveTargetsQuery, "page" | "size">) {
  const queryKey = queryKeys.groups.moveTargets(query);

  return useInfiniteQuery<
    ApiResponse<PageResponse<GroupMoveTargetDto>>,
    Error,
    InfiniteData<ApiResponse<PageResponse<GroupMoveTargetDto>>>,
    typeof queryKey,
    number
  >({
    getNextPageParam: (lastPage) => (lastPage.data.hasNext ? lastPage.data.number + 1 : undefined),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listMoveTargets({ ...query, page: pageParam, size: MOVE_TARGETS_PAGE_SIZE }),
    queryKey,
  });
}

export function useCreateMoveRequest() {
  return useGroupsMutation(createMoveRequest);
}

export function useCancelMoveRequest() {
  return useGroupsMutation(cancelMoveRequest);
}

/** Requests waiting for the signed-in leader's or instructor's answer. */
export function useMoveRequestInbox() {
  return useQuery({
    queryFn: listMoveRequestInbox,
    queryKey: queryKeys.groups.moveRequestInbox(),
    refetchOnWindowFocus: true,
  });
}

export function useApproveMoveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, shares }: { requestId: number; shares: GroupMoveShare[] }) =>
      approveMoveRequest(requestId, shares),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      // The student gets scores in the new group.
      queryClient.invalidateQueries({ queryKey: queryKeys.milestones.all });
    },
  });
}

export function useRejectMoveRequest() {
  return useGroupsMutation(({ reason, requestId }: { reason: string; requestId: number }) =>
    rejectMoveRequest(requestId, reason));
}
