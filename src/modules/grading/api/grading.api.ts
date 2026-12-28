import { apiDelete, apiDownload, apiGet, apiPost, apiPut } from "@/shared/lib";
import type { ApiResponse, PageResponse } from "@/shared/types";
import type {
  ExportGradesQuery,
  GroupGradeMatrixDto,
  MilestoneGroupGradeDto,
  MilestoneMemberScoreDto,
  UpsertMilestoneAttendanceRequest,
  UpsertMilestoneContributionsRequest,
  UpsertMilestoneGroupGradeRequest,
  UpsertContributionAgreementRequest,
  ContributionAgreementDto,
  GradeModerationOverviewDto,
  GradeModerationScope,
  GradeModerationSetting,
  GradingProgressDto,
  CourseHeadDto,
  CourseHeadScope,
  CourseGroupQuotasDto,
  HeadGroupDto,
  HeadGroupQuery,
  InstructorAssignmentPreviewDto,
  RegistrationWindowDto,
  SaveGroupQuotasRequest,
  AddMembersByHeadRequest,
  CreateGroupByHeadRequest,
  GroupGradedMilestoneDto,
  HeadGroupMembershipDto,
  UngroupedStudentDto,
  UngroupedStudentsQuery,
} from "../types";

export function gradeGroup(
  milestoneId: number,
  groupId: number,
  payload: UpsertMilestoneGroupGradeRequest,
) {
  return apiPut<ApiResponse<MilestoneGroupGradeDto>>(
    `/api/instructor/milestones/${milestoneId}/groups/${groupId}/grade`,
    payload,
  );
}

/** Saves who took part when the milestone was graded; the grade itself is not touched. */
export function saveCheckpointAttendance(
  milestoneId: number,
  groupId: number,
  payload: UpsertMilestoneAttendanceRequest,
) {
  return apiPut<ApiResponse<GroupGradeMatrixDto>>(
    `/api/instructor/milestones/${milestoneId}/groups/${groupId}/attendance`,
    payload,
  );
}

/** Removes the grade so the group can change its contribution split; the old grade is kept in history. */
export function reopenContributions(milestoneId: number, groupId: number, reason: string) {
  return apiPost<ApiResponse<GroupGradeMatrixDto>>(
    `/api/instructor/milestones/${milestoneId}/groups/${groupId}/reopen-contributions`,
    { reason },
  );
}

export function respondToContributions(groupId: number, milestoneId: number, payload: UpsertContributionAgreementRequest) {
  return apiPut<ApiResponse<ContributionAgreementDto>>(
    `/api/groups/${groupId}/milestones/${milestoneId}/contribution-agreement`,
    payload,
  );
}

export function updateContributions(
  groupId: number,
  milestoneId: number,
  payload: UpsertMilestoneContributionsRequest,
) {
  return apiPut<ApiResponse<MilestoneMemberScoreDto[]>>(
    `/api/groups/${groupId}/milestones/${milestoneId}/contributions`,
    payload,
  );
}

export function getGroupGradeMatrix(groupId: number) {
  return apiGet<ApiResponse<GroupGradeMatrixDto>>(
    `/api/groups/${groupId}/grades`,
  );
}

/** Closed terms whose groups were archived; filtering by one shows its grades, read-only. */
export function listArchivedGradeTerms() {
  return apiGet<ApiResponse<string[]>>("/api/instructor/grades/archived-terms");
}

/** Excel export: same columns as the CSV export, with column widths sized to the content. */
export function exportGrades(query: ExportGradesQuery) {
  return apiDownload(`/api/instructor/grades/export.xlsx`, { query });
}

/** Passing a preview returns the group scores it would give, without saving it. */
export function getGradeModeration(scope: GradeModerationScope, preview: GradeModerationSetting | null) {
  return apiGet<ApiResponse<GradeModerationOverviewDto>>("/api/admin/grade-moderations", {
    query: { ...scope, ...(preview ?? {}) },
  });
}

function moderationPath(scope: GradeModerationScope) {
  return `/api/admin/grade-moderations/${encodeURIComponent(scope.term)}/${encodeURIComponent(scope.courseCode)}`;
}

export function saveGradeModeration(scope: GradeModerationScope, payload: GradeModerationSetting) {
  return apiPut<ApiResponse<GradeModerationOverviewDto>>(moderationPath(scope), payload);
}

export function selectModeratedMilestone(scope: GradeModerationScope, milestoneId: number) {
  return apiPut<ApiResponse<GradeModerationOverviewDto>>(`${moderationPath(scope)}/milestone`, { milestoneId });
}

/** Per course and milestone: groups graded, and why the others are not graded yet. */
export function getGradingProgress(term: string) {
  return apiGet<ApiResponse<GradingProgressDto>>("/api/admin/grading-progress", { query: { term } });
}

export function getCourseHeads() {
  return apiGet<ApiResponse<CourseHeadDto[]>>("/api/admin/course-heads");
}

export function assignCourseHead(courseCode: string, accountId: number | null) {
  return apiPut<ApiResponse<CourseHeadDto>>(`/api/admin/course-heads/${encodeURIComponent(courseCode)}`, { accountId });
}

export function getHeadedCourses() {
  return apiGet<ApiResponse<string[]>>("/api/instructor/head/courses");
}

export function getHeadGradingProgress(scope: CourseHeadScope) {
  return apiGet<ApiResponse<GradingProgressDto>>("/api/instructor/head/grading-progress", { query: scope });
}

export function exportCourseGrades(scope: CourseHeadScope) {
  return apiDownload("/api/instructor/head/grades/export.xlsx", { query: scope });
}

export function getGroupQuotas(scope: CourseHeadScope) {
  return apiGet<ApiResponse<CourseGroupQuotasDto>>("/api/instructor/head/quotas", { query: scope });
}

export function saveGroupQuotas(payload: SaveGroupQuotasRequest) {
  return apiPut<ApiResponse<CourseGroupQuotasDto>>("/api/instructor/head/quotas", payload);
}

export function getRegistrationWindow(scope: CourseHeadScope) {
  return apiGet<ApiResponse<RegistrationWindowDto>>("/api/instructor/head/registration-window", { query: scope });
}

export function saveRegistrationWindow(payload: RegistrationWindowDto) {
  return apiPut<ApiResponse<RegistrationWindowDto>>("/api/instructor/head/registration-window", payload);
}

export function listHeadGroups(query: HeadGroupQuery) {
  return apiGet<ApiResponse<PageResponse<HeadGroupDto>>>("/api/instructor/head/groups", { query });
}

export function listUngroupedCourseStudents(query: UngroupedStudentsQuery) {
  return apiGet<ApiResponse<PageResponse<UngroupedStudentDto>>>("/api/instructor/head/ungrouped-students", { query });
}

export function createGroupAsHead(payload: CreateGroupByHeadRequest) {
  return apiPost<ApiResponse<HeadGroupMembershipDto>>("/api/instructor/head/groups", payload);
}

export function getGroupGradedMilestones(groupId: number) {
  return apiGet<ApiResponse<GroupGradedMilestoneDto[]>>(`/api/instructor/head/groups/${groupId}/graded-milestones`);
}

/** Adds all of the students or none. */
export function addMembersAsHead(groupId: number, payload: AddMembersByHeadRequest) {
  return apiPost<ApiResponse<HeadGroupMembershipDto>>(`/api/instructor/head/groups/${groupId}/members`, payload);
}

export function removeMemberAsHead(groupId: number, studentId: number) {
  return apiDelete<ApiResponse<HeadGroupMembershipDto>>(`/api/instructor/head/groups/${groupId}/members/${studentId}`);
}

export function previewGroupInstructor(groupId: number, instructorId: number) {
  return apiGet<ApiResponse<InstructorAssignmentPreviewDto>>(
    `/api/instructor/head/groups/${groupId}/instructor-preview`,
    { query: { instructorId } },
  );
}

/** Rejected with 409 when the instructor is at their quota, unless allowOverQuota is true. */
export function assignInstructorAsHead(groupId: number, instructorId: number, allowOverQuota: boolean) {
  return apiPut<ApiResponse<HeadGroupDto>>(
    `/api/instructor/head/groups/${groupId}/instructor`,
    { allowOverQuota, instructorId },
  );
}

export function unassignInstructorAsHead(groupId: number) {
  return apiDelete<ApiResponse<HeadGroupDto>>(`/api/instructor/head/groups/${groupId}/instructor`);
}
