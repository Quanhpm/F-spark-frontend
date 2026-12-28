import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/shared/lib";
import {
  addMembersAsHead,
  assignCourseHead,
  assignInstructorAsHead,
  createGroupAsHead,
  exportCourseGrades,
  exportGrades,
  getCourseHeads,
  getGroupQuotas,
  getHeadedCourses,
  getHeadGradingProgress,
  getGradeModeration,
  getGradingProgress,
  getGroupGradedMilestones,
  getGroupGradeMatrix,
  getRegistrationWindow,
  gradeGroup,
  listArchivedGradeTerms,
  listHeadGroups,
  listUngroupedCourseStudents,
  previewGroupInstructor,
  removeMemberAsHead,
  reopenContributions,
  updateContributions,
  respondToContributions,
  saveCheckpointAttendance,
  saveGradeModeration,
  saveGroupQuotas,
  saveRegistrationWindow,
  selectModeratedMilestone,
  unassignInstructorAsHead,
} from "../api";
import type {
  AddMembersByHeadRequest,
  CourseHeadScope,
  CreateGroupByHeadRequest,
  ExportGradesQuery,
  GradeModerationScope,
  GradeModerationSetting,
  HeadGroupQuery,
  RegistrationWindowDto,
  SaveGroupQuotasRequest,
  UpsertMilestoneAttendanceRequest,
  UpsertMilestoneContributionsRequest,
  UpsertMilestoneGroupGradeRequest,
  UngroupedStudentsQuery,
  UpsertContributionAgreementRequest,
} from "../types";

export function useGroupGradeMatrix(groupId: number | null | undefined) {
  return useQuery({
    enabled: typeof groupId === "number",
    queryFn: () => {
      if (typeof groupId !== "number") {
        throw new Error("Group ID is required.");
      }
      return getGroupGradeMatrix(groupId);
    },
    queryKey: typeof groupId === "number" ? queryKeys.grading.groupGradeMatrix(groupId) : ["grading", "groups", "empty"],
  });
}

export function useRespondToContributions(groupId: number, milestoneId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertContributionAgreementRequest) => respondToContributions(groupId, milestoneId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.grading.groupGradeMatrix(groupId) }),
  });
}

export function useGradeGroup(milestoneId: number, groupId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertMilestoneGroupGradeRequest) =>
      gradeGroup(milestoneId, groupId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.grading.groupGradeMatrix(groupId),
      });
      // Invalidate instructor milestone dashboard as well
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.dashboard.all, "instructor", "milestones"],
      });
    },
  });
}

export function useSaveCheckpointAttendance(milestoneId: number, groupId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertMilestoneAttendanceRequest) =>
      saveCheckpointAttendance(milestoneId, groupId, payload),
    onSuccess: (response) => {
      // The answer is the group's whole matrix, so the open form shows it without another request.
      queryClient.setQueryData(queryKeys.grading.groupGradeMatrix(groupId), response);
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.dashboard.all, "instructor", "milestones"],
      });
    },
  });
}

export function useReopenContributions(milestoneId: number, groupId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => reopenContributions(milestoneId, groupId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.grading.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}

export function useUpdateContributions(groupId: number, milestoneId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertMilestoneContributionsRequest) =>
      updateContributions(groupId, milestoneId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.grading.groupGradeMatrix(groupId),
      });
    },
  });
}

export function useArchivedGradeTerms() {
  return useQuery({
    queryFn: listArchivedGradeTerms,
    queryKey: queryKeys.grading.archivedTerms(),
  });
}

export function useExportGrades() {
  return useMutation({
    mutationFn: (query: ExportGradesQuery) => exportGrades(query),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `grades_export.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    },
  });
}

export function useGradeModeration(scope: GradeModerationScope, preview: GradeModerationSetting | null) {
  return useQuery({
    enabled: Boolean(scope.term),
    // Keeps the form in place while a preview loads.
    placeholderData: keepPreviousData,
    queryFn: () => getGradeModeration(scope, preview),
    queryKey: queryKeys.grading.moderation(scope.term, scope.courseCode, preview),
  });
}

function useInvalidateModeratedGrades() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.grading.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  };
}

export function useSaveGradeModeration(scope: GradeModerationScope) {
  const invalidate = useInvalidateModeratedGrades();
  return useMutation({
    mutationFn: (payload: GradeModerationSetting) => saveGradeModeration(scope, payload),
    onSuccess: invalidate,
  });
}

export function useSelectModeratedMilestone(scope: GradeModerationScope) {
  const invalidate = useInvalidateModeratedGrades();
  return useMutation({
    mutationFn: (milestoneId: number) => selectModeratedMilestone(scope, milestoneId),
    onSuccess: invalidate,
  });
}

export function useGradingProgress(term: string) {
  return useQuery({
    enabled: Boolean(term),
    queryFn: () => getGradingProgress(term),
    queryKey: queryKeys.grading.progress(term),
  });
}

export function useCourseHeads() {
  return useQuery({
    queryFn: getCourseHeads,
    queryKey: queryKeys.grading.courseHeads(),
  });
}

export function useAssignCourseHead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseCode, accountId }: { courseCode: string; accountId: number | null }) =>
      assignCourseHead(courseCode, accountId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.grading.courseHeads() });
    },
  });
}

/** Courses the signed-in instructor is head of subject of; only asked for instructors. */
export function useHeadedCourses(enabled = true) {
  return useQuery({
    enabled,
    queryFn: getHeadedCourses,
    queryKey: queryKeys.grading.headedCourses(),
    staleTime: 60_000,
  });
}

export function useHeadGradingProgress(scope: CourseHeadScope) {
  return useQuery({
    enabled: Boolean(scope.term && scope.courseCode),
    queryFn: () => getHeadGradingProgress(scope),
    queryKey: queryKeys.grading.headProgress(scope.term, scope.courseCode),
    retry: false,
  });
}

export function useExportCourseGrades() {
  return useMutation({
    mutationFn: (scope: CourseHeadScope) => exportCourseGrades(scope),
    onSuccess: (blob, scope) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `grades-${scope.term}-${scope.courseCode}-all-groups.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    },
  });
}

export function useGroupQuotas(scope: CourseHeadScope) {
  return useQuery({
    queryFn: () => getGroupQuotas(scope),
    queryKey: queryKeys.grading.headQuotas(scope.term, scope.courseCode),
    retry: false,
  });
}

export function useSaveGroupQuotas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGroupQuotasRequest) => saveGroupQuotas(payload),
    onSuccess: (response, { courseCode, term }) => {
      queryClient.setQueryData(queryKeys.grading.headQuotas(term, courseCode), response);
      // Over-quota marks of the group list, and the head's own claim limit on the group board.
      queryClient.invalidateQueries({ queryKey: [...queryKeys.grading.all, "head-groups"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
    },
  });
}

export function useRegistrationWindow(scope: CourseHeadScope) {
  return useQuery({
    queryFn: () => getRegistrationWindow(scope),
    queryKey: queryKeys.grading.registrationWindow(scope.term, scope.courseCode),
    retry: false,
  });
}

export function useSaveRegistrationWindow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegistrationWindowDto) => saveRegistrationWindow(payload),
    onSuccess: (response, { courseCode, term }) =>
      queryClient.setQueryData(queryKeys.grading.registrationWindow(term, courseCode), response),
  });
}

/** The course's groups, loaded page after page as the list scrolls. */
export function useHeadGroups(query: Omit<HeadGroupQuery, "page" | "size">) {
  return useInfiniteQuery({
    getNextPageParam: (lastPage: Awaited<ReturnType<typeof listHeadGroups>>) =>
      lastPage.data.hasNext ? lastPage.data.number + 1 : undefined,
    initialPageParam: 0,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => listHeadGroups({ ...query, page: pageParam, size: 20 }),
    queryKey: queryKeys.grading.headGroups(query),
    retry: false,
  });
}

export function useUngroupedCourseStudents(query: Omit<UngroupedStudentsQuery, "page" | "size">) {
  return useInfiniteQuery({
    getNextPageParam: (lastPage: Awaited<ReturnType<typeof listUngroupedCourseStudents>>) =>
      lastPage.data.hasNext ? lastPage.data.number + 1 : undefined,
    initialPageParam: 0,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => listUngroupedCourseStudents({ ...query, page: pageParam, size: 20 }),
    queryKey: queryKeys.grading.headUngroupedStudents(query),
    retry: false,
  });
}

/** What a student added to the group needs a share of; asked each time, as grading goes on meanwhile. */
export function useGroupGradedMilestones(groupId: number | null) {
  return useQuery({
    enabled: groupId !== null,
    gcTime: 0,
    queryFn: () => getGroupGradedMilestones(groupId!),
    queryKey: queryKeys.grading.headGradedMilestones(groupId),
    retry: false,
    staleTime: 0,
  });
}

/** Asked each time an instructor is chosen: groups and grades may have changed since. */
export function useGroupInstructorPreview(groupId: number, instructorId: number | null) {
  return useQuery({
    enabled: instructorId !== null,
    gcTime: 0,
    queryFn: () => previewGroupInstructor(groupId, instructorId!),
    queryKey: queryKeys.grading.headAssignmentPreview(groupId, instructorId),
    retry: false,
    staleTime: 0,
  });
}

function useInvalidateHeadGroups() {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of [
      queryKeys.grading.all,
      queryKeys.groups.all,
      queryKeys.dashboard.all,
      queryKeys.milestones.all,
    ]) {
      queryClient.invalidateQueries({ queryKey });
    }
  };
}

export function useAssignInstructorAsHead() {
  const invalidate = useInvalidateHeadGroups();
  return useMutation({
    mutationFn: ({ allowOverQuota, groupId, instructorId }: {
      allowOverQuota: boolean;
      groupId: number;
      instructorId: number;
    }) => assignInstructorAsHead(groupId, instructorId, allowOverQuota),
    onSuccess: invalidate,
  });
}

export function useUnassignInstructorAsHead() {
  const invalidate = useInvalidateHeadGroups();
  return useMutation({
    mutationFn: (groupId: number) => unassignInstructorAsHead(groupId),
    onSuccess: invalidate,
  });
}

export function useCreateGroupAsHead() {
  const invalidate = useInvalidateHeadGroups();
  return useMutation({
    mutationFn: (payload: CreateGroupByHeadRequest) => createGroupAsHead(payload),
    onSuccess: invalidate,
  });
}

export function useAddMembersAsHead() {
  const invalidate = useInvalidateHeadGroups();
  return useMutation({
    mutationFn: ({ groupId, ...payload }: AddMembersByHeadRequest & { groupId: number }) => addMembersAsHead(groupId, payload),
    onSuccess: invalidate,
  });
}

export function useRemoveMemberAsHead() {
  const invalidate = useInvalidateHeadGroups();
  return useMutation({
    mutationFn: ({ groupId, studentId }: { groupId: number; studentId: number }) => removeMemberAsHead(groupId, studentId),
    onSuccess: invalidate,
  });
}
