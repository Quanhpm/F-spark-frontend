import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/shared/lib";
import {
  assignCourseHead,
  exportCourseGrades,
  exportGrades,
  getCourseHeads,
  getHeadedCourses,
  getHeadGradingProgress,
  getGradeModeration,
  getGradingProgress,
  getGroupGradeMatrix,
  gradeGroup,
  listArchivedGradeTerms,
  reopenContributions,
  updateContributions,
  respondToContributions,
  saveGradeModeration,
  selectModeratedMilestone,
} from "../api";
import type {
  CourseHeadScope,
  ExportGradesQuery,
  GradeModerationScope,
  GradeModerationSetting,
  UpsertMilestoneContributionsRequest,
  UpsertMilestoneGroupGradeRequest,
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
