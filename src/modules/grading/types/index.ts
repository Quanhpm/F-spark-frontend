import type { MeetingAttendanceStatus } from "@/modules/mentoring";
import type { ISODateTimeString } from "@/shared/types";

export type MilestoneGroupGradeDto = {
  id: number;
  milestoneId: number;
  groupId: number;
  score: number;
  maxScoreSnapshot: number;
  weightSnapshot: number;
  feedback: string | null;
  instructorId: number;
  gradedAt: ISODateTimeString;
  contributionsComplete: boolean;
  gradeComplete: boolean;
};

export type MilestoneColumn = {
  milestoneId: number;
  title: string;
  weight: number;
  maxScore: number;
  /** Null while ungraded, and always null for students, who cannot see scores. */
  groupGrade: MilestoneGroupGradeDto | null;
  graded: boolean;
  contributionsComplete: boolean;
  /** NO_OBJECTION: graded while some members had not responded; their silence counts as no objection. */
  contributionAgreementStatus: "NOT_SUBMITTED" | "PENDING" | "CHANGES_REQUESTED" | "AGREED" | "NO_OBJECTION";
  contributionRevision: number;
  approvedCount: number;
  requiredCount: number;
  gradeComplete: boolean;
  /** The course's final milestone, which the admin moderates. False for students. */
  moderated: boolean;
  /** Group score after the admin's moderation; null when not moderated, not graded, or for students. */
  moderatedGroupScore: number | null;
  /** The latest time the instructor reopened this milestone's contributions. */
  lastReopen: ReopenInfo | null;
};

export type ReopenInfo = {
  reopenedAt: ISODateTimeString;
  reopenedByEmail: string;
  reason: string;
  /** The removed group score; null for students. */
  previousScore: number | null;
};

export type CheckpointAttendance = {
  status: MeetingAttendanceStatus;
  note: string | null;
  markedAt: ISODateTimeString;
  markedBy: string | null;
};

export type MemberMilestoneScore = {
  milestoneId: number;
  contributionPercent: number | null;
  /** Null while ungraded, and always null for students. */
  calculatedScore: number | null;
  agreementDecision: "AGREE" | "REQUEST_CHANGES" | null;
  agreementReason: string | null;
  agreementRespondedAt: ISODateTimeString | null;
  complete: boolean;
  /** Member score after moderation; null when not moderated, not graded, or for students. */
  moderatedScore: number | null;
  /** Points the instructor added after the contribution share, part of both scores; null for students. */
  adjustment: number | null;
  adjustmentReason: string | null;
  /** Whether the member took part when this milestone was graded; null until marked. Students get it without the note. */
  checkpointAttendance?: CheckpointAttendance | null;
};

export type MemberRow = {
  studentId: number;
  studentCode: string;
  studentName: string;
  /** Always null for students. */
  totalScore: number | null;
  complete: boolean;
  milestoneScores: MemberMilestoneScore[];
  /** FAP class of the student; only set when the course counts attendance. */
  fapClassCode: string | null;
  /** 0-10 score from the FAP class lecturer; only set when the course counts attendance, never for students. */
  attendanceScore: number | null;
};

export type GroupGradeMatrixDto = {
  groupId: number;
  groupName: string;
  groupNo: string;
  term: string;
  courseCode: string;
  milestones: MilestoneColumn[];
  members: MemberRow[];
  complete: boolean;
  /** Share (0-100) of the final score that comes from FAP class attendance; 0 = none. */
  attendanceWeight: number;
  /** Admin moderation of the final milestone; null when scores count as graded, and for students. */
  moderation: GradeModerationSetting | null;
};

/** PERCENT multiplies the group score; POINTS subtracts from it on the 10-point scale. */
export type GradeModerationType = "PERCENT" | "POINTS";

export type GradeModerationSetting = {
  type: GradeModerationType;
  value: number;
};

export type GradeModerationChange = GradeModerationSetting & {
  changedAt: ISODateTimeString;
  changedByEmail: string | null;
};

export type GradeModerationGroup = {
  groupId: number;
  groupNo: string | null;
  groupName: string;
  instructorLabel: string | null;
  milestoneTitle: string | null;
  status: "GRADED" | "UNGRADED" | "NO_INSTRUCTOR" | "NO_MILESTONE";
  maxScore: number | null;
  scoreBefore: number | null;
  scoreAfter: number | null;
};

export type GradeModerationInstructor = {
  instructorId: number;
  instructorLabel: string;
  groupCount: number;
  /** Null until one of the instructor's milestones is marked as the moderated one. */
  milestoneId: number | null;
  options: { milestoneId: number; title: string; weight: number | null }[];
};

export type GradeModerationOverviewDto = {
  term: string;
  courseCode: string;
  milestoneTitle: string;
  editable: boolean;
  current: GradeModerationChange | null;
  /** The setting scoreAfter is calculated with: the previewed one, or else the current one. */
  applied: GradeModerationSetting | null;
  history: GradeModerationChange[];
  totalGroups: number;
  gradedGroups: number;
  groups: GradeModerationGroup[];
  instructors: GradeModerationInstructor[];
};

export type GradeModerationScope = {
  courseCode: string;
  term: string;
};

export type MilestoneMemberScoreDto = {
  id: number;
  milestoneId: number;
  groupId: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  contributionPercent: number;
  calculatedScore: number;
  maxScoreSnapshot: number;
  weightSnapshot: number;
};

export type UpsertMilestoneGroupGradeRequest = {
  score: number;
  feedback?: string;
  /** Members left out keep the adjustment they have; 0 removes it. */
  memberAdjustments?: {
    studentId: number;
    adjustment: number;
    reason?: string;
  }[];
};

/** Members left out keep the attendance they have. */
export type UpsertMilestoneAttendanceRequest = {
  attendances: {
    studentId: number;
    status: MeetingAttendanceStatus;
    note: string | null;
  }[];
};

export type UpsertMilestoneContributionsRequest = {
  items: {
    studentId: number;
    contributionPercent: number;
  }[];
};

export type ExportGradesQuery = {
  term?: string;
  courseCode?: string;
  groupId?: number;
};

export type UpsertContributionAgreementRequest = {
  decision: "AGREE" | "REQUEST_CHANGES";
  reason?: string;
};

export type ContributionAgreementDto = {
  revision: number;
  status: MilestoneColumn["contributionAgreementStatus"];
  approvedCount: number;
  requiredCount: number;
  studentId: number;
  decision: "AGREE" | "REQUEST_CHANGES";
  reason: string | null;
  respondedAt: ISODateTimeString;
};

export type GroupProgressStatus = "GRADED" | "READY_TO_GRADE" | "CHANGES_REQUESTED" | "CONTRIBUTIONS_MISSING";

export type UngradedReason = Exclude<GroupProgressStatus, "GRADED">;

export type GradingProgressInstructor = {
  instructorId: number;
  instructorCode: string | null;
  instructorName: string | null;
  totalGroups: number;
  gradedGroups: number;
};

export type GradingProgressGroup = {
  groupId: number;
  groupNo: string | null;
  groupName: string | null;
  instructorId: number;
  instructorName: string | null;
  status: GroupProgressStatus;
};

export type GradingProgressMilestone = {
  title: string;
  totalGroups: number;
  gradedGroups: number;
  readyToGrade: number;
  changesRequested: number;
  contributionsMissing: number;
  instructors: GradingProgressInstructor[];
  /** Every group of the milestone, graded or not, with its status. */
  groups: GradingProgressGroup[];
  /** One of the course's standard milestones (Checkpoint 1-4 / Outcome 1-3). */
  standard: boolean;
  /** The course's final, moderated milestone (Checkpoint 4 / Outcome 3). */
  finalMilestone: boolean;
};

export type GradingProgressCourse = {
  courseCode: string;
  totalGroups: number;
  groupsWithoutInstructor: number;
  milestones: GradingProgressMilestone[];
};

export type GradingProgressDto = {
  term: string;
  courses: GradingProgressCourse[];
};

/** A course and its head of subject; the instructor fields are null when the course has none. */
export type CourseHeadDto = {
  courseCode: string;
  instructorId: number | null;
  /** The instructor's account id, which the admin sends to pick a head. */
  accountId: number | null;
  instructorCode: string | null;
  instructorName: string | null;
  instructorEmail: string | null;
  assignedAt: string | null;
};

export type CourseHeadScope = {
  term: string;
  courseCode: string;
};

/** An instructor of a course: the FAP classes they teach and their groups against the quota. */
export type InstructorGroupLoad = {
  instructorId: number;
  instructorCode: string | null;
  fullName: string | null;
  active: boolean;
  fapClasses: string[];
  currentGroups: number;
  /** Quota by the course's formula; null while no FAP class is stored. */
  suggestedGroups: number | null;
  /** The saved quota; null when the instructor has no limit. */
  maxGroups: number | null;
  /** Groups that would like this instructor, whoever supervises them. */
  registeredGroups: number;
};

export type CourseGroupQuotasDto = {
  term: string;
  courseCode: string;
  /** Whether any quota is saved. */
  limited: boolean;
  totalGroups: number;
  unassignedGroups: number;
  totalClasses: number;
  /** FAP classes whose lecturer code matches no instructor. */
  unmatchedClasses: string[];
  instructors: InstructorGroupLoad[];
};

/** Replaces every quota of the term and course; instructors who are left out have no limit. */
export type SaveGroupQuotasRequest = CourseHeadScope & {
  quotas: Array<{ instructorId: number; maxGroups: number }>;
};

/** Whether group leaders of the course may register an instructor now, and until when. */
export type RegistrationWindowDto = CourseHeadScope & {
  open: boolean;
  closesAt: string | null;
};

/** NOT_PREFERRED: the group has an instructor, but not the one it registered. */
export type HeadGroupFilter = "ALL" | "UNASSIGNED" | "OVER_QUOTA" | "NOT_PREFERRED" | "NOT_REGISTERED";

export type HeadGroupQuery = CourseHeadScope & {
  filter?: HeadGroupFilter;
  instructorId?: number;
  registeredInstructorId?: number;
  search?: string;
  page?: number;
  size?: number;
};

export type HeadGroupMemberDto = {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string | null;
  major: string | null;
  role: "LEADER" | "MEMBER" | null;
  fapClass: string | null;
  /** The lecturer's instructor code, or the code as written in the file when it matches nobody. */
  fapLecturerCode: string | null;
  fapLecturerName: string | null;
  fapLecturerId: number | null;
};

export type HeadGroupDto = {
  id: number;
  term: string;
  courseCode: string;
  groupNo: string;
  name: string;
  projectName: string | null;
  ideaDescription: string | null;
  researchDomain: string | null;
  mentorNames: string[];
  instructorId: number | null;
  instructorCode: string | null;
  instructorName: string | null;
  overQuota: boolean;
  /** The instructor the group would like; null when it registered nobody. */
  registeredInstructorId: number | null;
  registeredInstructorCode: string | null;
  registeredInstructorName: string | null;
  members: HeadGroupMemberDto[];
};

/** A student of the course without a group. */
export type UngroupedStudentDto = {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string;
  major: string | null;
  /** Null when no FAP class of the course is known. */
  fapClass: string | null;
  fapLecturerCode: string | null;
};

export type UngroupedStudentsQuery = CourseHeadScope & {
  includeWithoutClass?: boolean;
  search?: string;
  page?: number;
  size?: number;
};

export type CreateGroupByHeadRequest = CourseHeadScope & {
  name: string;
  studentIds: number[];
  leaderId: number;
};

export type AddMembersByHeadRequest = {
  studentIds: number[];
  /** One per student and graded milestone. */
  shares: Array<{ studentId: number; milestoneId: number; contributionPercent: number }>;
};

/** A group after the head of subject created it or changed its members; memberCount 0 means it was deleted. */
export type HeadGroupMembershipDto = {
  groupId: number;
  groupNo: string;
  name: string;
  memberCount: number;
};

export type GroupGradedMilestoneDto = {
  milestoneId: number;
  title: string;
  groupScore: number;
  maxScore: number;
};

export type MilestoneWorkDto = {
  title: string;
  graded: boolean;
  /** Why the work stays behind; null for work that moves along. */
  reason: "NO_MATCHING_MILESTONE" | "DIFFERENT_MAX_SCORE" | "ALREADY_HAS_WORK" | null;
};

/** What giving a group to an instructor would do. */
export type InstructorAssignmentPreviewDto = {
  instructorId: number;
  currentGroups: number;
  maxGroups: number | null;
  overQuota: boolean;
  movedWork: MilestoneWorkDto[];
  keptWork: MilestoneWorkDto[];
};
