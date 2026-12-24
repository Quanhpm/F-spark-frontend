import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib";

import {
  cancelInstructorRegistration,
  getInstructorRegistration,
  registerInstructor,
} from "../api";

export function useInstructorRegistration(groupId: number) {
  return useQuery({
    queryFn: () => getInstructorRegistration(groupId),
    queryKey: queryKeys.groups.instructorRegistration(groupId),
    retry: false,
  });
}

/** Registers the instructor, or cancels the registration when it is null. */
export function useSaveInstructorRegistration(groupId: number) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.groups.instructorRegistration(groupId);

  return useMutation({
    mutationFn: (instructorId: number | null) =>
      instructorId === null
        ? cancelInstructorRegistration(groupId)
        : registerInstructor(groupId, instructorId),
    // Registration may have closed, or the leader changed, since the page was loaded.
    onError: () => queryClient.invalidateQueries({ queryKey }),
    onSuccess: (response) => queryClient.setQueryData(queryKey, response),
  });
}
