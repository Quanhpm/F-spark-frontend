import type {
  GroupStatus,
  ISODateTimeString,
  MeetingStatus,
  TaskPriority,
  TaskStatus,
} from "@/shared/types";

export type DashboardRecord = Record<string, unknown>;

export type DashboardStatsDto = {
  totalGroups: number;
  totalProjects: number;
  totalMentors: number;
  totalMeetings: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  progressPercent: number;
};

import type { GroupMentorDto } from "@/modules/groups";

export type DashboardGroupProgressDto = {
  groupId: number;
  term: string;
  courseCode: string;
  groupNo: string;
  groupName: string;
  projectName: string | null;
  status: GroupStatus;
  mentorId: number | null;
  mentorCode: string | null;
  mentorName: string | null;
  mentors?: GroupMentorDto[];
  memberCount: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  progressPercent: number;
  nextDueAt: ISODateTimeString | null;
  updatedAt: ISODateTimeString;
};

export type DashboardCheckpointDto = {
  taskId: number;
  groupId: number;
  groupName: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: ISODateTimeString | null;
  overdue: boolean;
};

export type DashboardStudentProgressDto = {
  stats: DashboardStatsDto;
  groups: DashboardGroupProgressDto[];
  checkpoints: DashboardCheckpointDto[];
};

export type DashboardMeetingDto = {
  id: number;
  groupId: number;
  groupName: string;
  groupNo: string;
  mentorId: number;
  mentorCode: string;
  mentorName: string;
  startAt: ISODateTimeString;
  endAt: ISODateTimeString;
  status: MeetingStatus;
  meetLink?: string | null;
};

export type DashboardProjectDto = {
  groupId: number;
  term: string;
  courseCode: string;
  groupNo: string;
  groupName: string;
  projectName: string | null;
  ideaDescription: string | null;
  researchDomain: string | null;
  groupStatus: GroupStatus;
  progressPercent: number;
};

export type AdminDashboardMeetingDto = DashboardRecord & {
  id?: number | null;
  meetingId?: number | null;
  slotId?: number | null;
  groupId?: number | null;
  groupName?: string | null;
  groupNo?: string | null;
  mentorId?: number | null;
  mentorCode?: string | null;
  mentorName?: string | null;
  bookedByStudentName?: string | null;
  startAt?: ISODateTimeString | null;
  endAt?: ISODateTimeString | null;
  meetLink?: string | null;
  status?: string | null;
};

export type AdminDashboardProjectDto = DashboardRecord & {
  id?: number | null;
  projectId?: number | null;
  title?: string | null;
  name?: string | null;
  projectName?: string | null;
  groupId?: number | null;
  groupName?: string | null;
  groupNo?: string | null;
  mentorName?: string | null;
  progressPercent?: number | null;
  completedTaskCount?: number | null;
  totalTaskCount?: number | null;
  overdueTaskCount?: number | null;
  status?: string | null;
};

export type AdminDashboardMentorDto = DashboardRecord & {
  id?: number | null;
  mentorId?: number | null;
  mentorCode?: string | null;
  fullName?: string | null;
  mentorName?: string | null;
  email?: string | null;
  assignedGroupCount?: number | null;
  groupCount?: number | null;
  scheduledMeetingCount?: number | null;
  meetingCount?: number | null;
  availabilitySlotCount?: number | null;
  status?: string | null;
};

export type AdminDashboardGroupProgressDto = DashboardRecord & {
  id?: number | null;
  groupId?: number | null;
  groupName?: string | null;
  name?: string | null;
  groupNo?: string | null;
  courseCode?: string | null;
  term?: string | null;
  projectName?: string | null;
  leaderName?: string | null;
  mentorName?: string | null;
  mentors?: GroupMentorDto[];
  memberCount?: number | null;
  progressPercent?: number | null;
  completedTaskCount?: number | null;
  completedTasks?: number | null;
  totalTaskCount?: number | null;
  totalTasks?: number | null;
  overdueTaskCount?: number | null;
  overdueTasks?: number | null;
  status?: string | null;
};

export type AdminDashboardExecutionStatusDto = DashboardRecord & {
  totalProjects?: number | null;
  activeProjects?: number | null;
  completedProjects?: number | null;
  totalGroups?: number | null;
  activeGroups?: number | null;
  totalMentors?: number | null;
  totalMeetings?: number | null;
  scheduledMeetings?: number | null;
  canceledMeetings?: number | null;
  completionPercent?: number | null;
  progressPercent?: number | null;
  overdueTaskCount?: number | null;
  status?: string | null;
};

export type DashboardMilestoneStatusDto = {
  milestoneId: number;
  milestoneTitle: string;
  groupId: number;
  groupName: string;
  groupNo: string;
  deadlineAt: ISODateTimeString | null;
  submitted: boolean;
  submittedAt: ISODateTimeString | null;
  late: boolean;
  submissionStatus: "SUBMITTED" | "RESUBMITTED" | "GRADED" | null;
  graded: boolean;
  score: number | null;
  maxScoreSnapshot: number | null;
  /** Group score after the admin's moderation; null when not moderated or not graded. */
  moderatedScore: number | null;
  contributionsComplete: boolean;
  gradeComplete: boolean;
  /** The term is closed; grades can be viewed but not changed. */
  termClosed: boolean;
  /** The closed term's groups and students were archived. */
  archived: boolean;
  /** Who took part when the milestone was graded; null until anyone is marked, and always for students. */
  attendance?: { attended: number; marked: number; total: number } | null;
};

export type InstructorMilestoneDashboardQuery = {
  term?: string;
  courseCode?: string;
  groupId?: number;
};

/** UPCOMING: meetings from now on, soonest first. PAST: started meetings, most recent first. */
export type AdminDashboardTimelineScope = "UPCOMING" | "PAST";

export type AdminDashboardTimelineQuery = {
  scope?: AdminDashboardTimelineScope;
  page?: number;
  size?: number;
};

export type AdminDashboardOverviewQuery = {
  term?: string;
  courseCode?: string;
  limit?: number;
};

export type TopProblemDto = {
  problemId: number;
  problemCode: string;
  problemTitle: string;
  selectionCount: number;
};

export type TopDomainDto = {
  domainId: number;
  domainCode: string;
  domainName: string;
  selectionCount: number;
};

export type AdminDashboardOverviewDto = {
  totalActiveStudents: number;
  totalActiveMentors: number;
  topProblems: TopProblemDto[];
  topDomains: TopDomainDto[];
};
