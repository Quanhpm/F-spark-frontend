type QueryFilters = Record<string, unknown> | undefined;

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: ["auth", "me"] as const,
  },
  profile: {
    all: ["profile"] as const,
    me: () => [...queryKeys.profile.all, "me"] as const,
  },
  users: {
    all: ["admin-users"] as const,
    lists: () => [...queryKeys.users.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.users.lists(), filters ?? {}] as const,
    detail: (id: number) => [...queryKeys.users.all, "detail", id] as const,
  },
  imports: {
    all: ["imports"] as const,
    batch: (id: number) => [...queryKeys.imports.all, "batch", id] as const,
    batchErrors: (id: number, filters?: QueryFilters) =>
      [...queryKeys.imports.batch(id), "errors", filters ?? {}] as const,
  },
  features: {
    all: ["features"] as const,
    mine: () => [...queryKeys.features.all, "mine"] as const,
    adminList: () => [...queryKeys.features.all, "admin"] as const,
    history: (key: string) => [...queryKeys.features.all, "history", key] as const,
  },
  backups: {
    all: ["backups"] as const,
    lists: () => [...queryKeys.backups.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.backups.lists(), filters ?? {}] as const,
    detail: (id: number) => [...queryKeys.backups.all, "detail", id] as const,
    schedule: () => [...queryKeys.backups.all, "schedule"] as const,
  },
  groups: {
    all: ["groups"] as const,
    lists: () => [...queryKeys.groups.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.groups.lists(), filters ?? {}] as const,
    discover: (filters?: QueryFilters) =>
      [...queryKeys.groups.all, "discover", filters ?? {}] as const,
    adminList: (filters?: QueryFilters) =>
      [...queryKeys.groups.all, "admin", "list", filters ?? {}] as const,
    detail: (id: number) => [...queryKeys.groups.all, "detail", id] as const,
    studentMe: () => [...queryKeys.groups.all, "student", "me"] as const,
    mentorMe: () => [...queryKeys.groups.all, "mentor", "me"] as const,
    invitations: (groupId: number) =>
      [...queryKeys.groups.all, groupId, "invitations"] as const,
    myInvitations: () =>
      [...queryKeys.groups.all, "invitations", "me"] as const,
    joinRequests: (groupId: number) =>
      [...queryKeys.groups.all, groupId, "join-requests"] as const,
    myJoinRequests: () =>
      [...queryKeys.groups.all, "join-requests", "me"] as const,
    instructorRegistration: (groupId: number) =>
      [...queryKeys.groups.all, groupId, "instructor-registration"] as const,
    instructorMe: (filters?: QueryFilters) =>
      [...queryKeys.groups.all, "instructor", "me", filters ?? {}] as const,
    instructorBoard: (filters?: QueryFilters) =>
      [...queryKeys.groups.all, "instructor", "board", filters ?? {}] as const,
    recruitmentRoles: () =>
      [...queryKeys.groups.all, "recruitment-roles"] as const,
    membershipLocks: () =>
      [...queryKeys.groups.all, "membership-locks"] as const,
    myMoveRequests: () =>
      [...queryKeys.groups.all, "move-requests", "me"] as const,
    moveRequestInbox: () =>
      [...queryKeys.groups.all, "move-requests", "inbox"] as const,
    moveTargets: (filters?: QueryFilters) =>
      [...queryKeys.groups.all, "move-requests", "targets", filters ?? {}] as const,
  },
  students: {
    all: ["students"] as const,
    detail: (id: number) => [...queryKeys.students.all, "detail", id] as const,
    ungrouped: (filters?: QueryFilters) =>
      [...queryKeys.students.all, "ungrouped", filters ?? {}] as const,
  },
  mentoring: {
    all: ["mentoring"] as const,
    availability: () => [...queryKeys.mentoring.all, "availability"] as const,
    googleCalendar: () => [...queryKeys.mentoring.all, "google-calendar"] as const,
    adminMeetingsAll: () =>
      [...queryKeys.mentoring.all, "admin", "meetings"] as const,
    adminMeetings: (filters?: QueryFilters) =>
      [...queryKeys.mentoring.adminMeetingsAll(), filters ?? {}] as const,
    adminMentorActivityAll: () =>
      [...queryKeys.mentoring.all, "admin", "mentor-activity"] as const,
    adminMentorActivity: (filters?: QueryFilters) =>
      [...queryKeys.mentoring.adminMentorActivityAll(), filters ?? {}] as const,
    adminMentorSlots: (mentorId: number, filters?: QueryFilters) =>
      [
        ...queryKeys.mentoring.adminMentorActivityAll(),
        mentorId,
        "slots",
        filters ?? {},
      ] as const,
    meetingReopenHistory: (meetingId: number) =>
      [...queryKeys.mentoring.adminMeetingsAll(), meetingId, "reopen-history"] as const,
    myMeetingsAll: () => [...queryKeys.mentoring.all, "meetings", "me"] as const,
    myMeetings: (filters?: QueryFilters) =>
      [...queryKeys.mentoring.myMeetingsAll(), filters ?? {}] as const,
    myCalendarMeetings: () =>
      [...queryKeys.mentoring.all, "meetings", "calendar"] as const,
    groupAvailability: (groupId: number) =>
      [...queryKeys.mentoring.all, "groups", groupId, "availability"] as const,
    meetings: (groupId: number) =>
      [...queryKeys.mentoring.all, "groups", groupId, "meetings"] as const,
    attendanceAll: () => [...queryKeys.mentoring.all, "attendance"] as const,
    meetingAttendance: (meetingId: number) =>
      [...queryKeys.mentoring.attendanceAll(), "meeting", meetingId] as const,
    meetingAttendanceHistory: (meetingId: number) =>
      [...queryKeys.mentoring.attendanceAll(), "meeting", meetingId, "history"] as const,
    groupAttendanceSummary: (groupId: number) =>
      [...queryKeys.mentoring.attendanceAll(), "group", groupId] as const,
    adminAttendanceSummaries: (filters?: QueryFilters) =>
      [...queryKeys.mentoring.attendanceAll(), "admin", filters ?? {}] as const,
  },
  problems: {
    all: ["problems"] as const,
    lists: () => [...queryKeys.problems.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.problems.lists(), filters ?? {}] as const,
    detail: (id: number) => [...queryKeys.problems.all, "detail", id] as const,
    domains: (filters?: QueryFilters) =>
      [...queryKeys.problems.all, "domains", filters ?? {}] as const,
    criteria: () => [...queryKeys.problems.all, "criteria"] as const,
    pendingInstructor: () =>
      [...queryKeys.problems.all, "instructor", "pending"] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    boards: (groupId: number) => ["groups", groupId, "boards"] as const,
    boardDetail: (groupId: number, boardId: number) =>
      ["groups", groupId, "boards", boardId] as const,
    board: (groupId: number, filters?: QueryFilters) =>
      ["groups", groupId, "board", filters ?? {}] as const,
    detail: (groupId: number, taskId: number) =>
      ["groups", groupId, "tasks", taskId] as const,
    mine: (filters?: QueryFilters) =>
      [...queryKeys.tasks.all, "me", filters ?? {}] as const,
  },
  attendance: {
    all: ["attendance"] as const,
    myCourses: () => [...queryKeys.attendance.all, "my-courses"] as const,
    myClasses: (filters?: QueryFilters) =>
      [...queryKeys.attendance.all, "my-classes", filters ?? {}] as const,
    policies: (term: string) => [...queryKeys.attendance.all, "policies", term] as const,
    enrollments: (filters?: QueryFilters) =>
      [...queryKeys.attendance.all, "enrollments", filters ?? {}] as const,
  },
  grading: {
    all: ["grading"] as const,
    groupGradeMatrix: (groupId: number) =>
      [...queryKeys.grading.all, "groups", groupId, "matrix"] as const,
    archivedTerms: () => [...queryKeys.grading.all, "archived-terms"] as const,
    moderation: (term: string, courseCode: string, preview: QueryFilters | null) =>
      [...queryKeys.grading.all, "moderation", term, courseCode, preview] as const,
    progress: (term: string) => [...queryKeys.grading.all, "progress", term] as const,
    courseHeads: () => [...queryKeys.grading.all, "course-heads"] as const,
    headedCourses: () => [...queryKeys.grading.all, "headed-courses"] as const,
    headProgress: (term: string, courseCode: string) =>
      [...queryKeys.grading.all, "head-progress", term, courseCode] as const,
    headQuotas: (term: string, courseCode: string) =>
      [...queryKeys.grading.all, "head-quotas", term, courseCode] as const,
    registrationWindow: (term: string, courseCode: string) =>
      [...queryKeys.grading.all, "registration-window", term, courseCode] as const,
    headGroups: (query: object) => [...queryKeys.grading.all, "head-groups", query] as const,
    headUngroupedStudents: (query: object) => [...queryKeys.grading.all, "head-ungrouped", query] as const,
    headGradedMilestones: (groupId: number | null) =>
      [...queryKeys.grading.all, "head-groups", groupId, "graded-milestones"] as const,
    headAssignmentPreview: (groupId: number, instructorId: number | null) =>
      [...queryKeys.grading.all, "head-groups", groupId, "preview", instructorId] as const,
    milestoneContributions: (groupId: number, milestoneId: number) =>
      [...queryKeys.grading.all, "groups", groupId, "milestones", milestoneId, "contributions"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    studentGroups: () => [...queryKeys.dashboard.all, "student", "groups"] as const,
    studentProjects: () =>
      [...queryKeys.dashboard.all, "student", "projects"] as const,
    studentProgress: () =>
      [...queryKeys.dashboard.all, "student", "progress"] as const,
    mentorGroups: () => [...queryKeys.dashboard.all, "mentor", "groups"] as const,
    mentorMeetings: () =>
      [...queryKeys.dashboard.all, "mentor", "meetings"] as const,
    instructorMilestones: (term?: string, courseCode?: string, groupId?: number) =>
      [...queryKeys.dashboard.all, "instructor", "milestones", { term, courseCode, groupId }] as const,
    studentMilestones: (groupId: number) =>
      [...queryKeys.dashboard.all, "student", "milestones", groupId] as const,
    admin: {
      all: ["dashboard", "admin"] as const,
      timeline: (query: object = {}) =>
        [...queryKeys.dashboard.admin.all, "timeline", query] as const,
      projects: () => [...queryKeys.dashboard.admin.all, "projects"] as const,
      mentors: () => [...queryKeys.dashboard.admin.all, "mentors"] as const,
      groups: () => [...queryKeys.dashboard.admin.all, "groups"] as const,
      executionStatus: () =>
        [...queryKeys.dashboard.admin.all, "execution-status"] as const,
      overview: (filters?: QueryFilters) =>
        [...queryKeys.dashboard.admin.all, "overview", filters ?? {}] as const,
    },
  },
  notifications: {
    all: ["notifications"] as const,
    lists: () => [...queryKeys.notifications.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.notifications.lists(), filters ?? {}] as const,
    unreadCount: () =>
      [...queryKeys.notifications.all, "unread-count"] as const,
  },
  chat: {
    all: ["chat"] as const,
    rooms: () => ["chat", "rooms"] as const,
    unreadCount: () => ["chat", "unread-count"] as const,
    messagesRoot: () => ["chat", "groups"] as const,
    messages: (groupId: number) => ["chat", "groups", groupId, "messages"] as const,
    emptyMessages: () => ["chat", "groups", "empty", "messages"] as const,
    receiptsRoot: () => ["chat", "read-receipts"] as const,
    receipts: (groupId: number) => ["chat", "read-receipts", groupId] as const,
  },
  feedback: {
    all: ["feedback"] as const,
    me: (filters?: QueryFilters) =>
      [...queryKeys.feedback.all, "me", filters ?? {}] as const,
    received: (filters?: QueryFilters) =>
      [...queryKeys.feedback.all, "received", filters ?? {}] as const,
    admin: (filters?: QueryFilters) =>
      [...queryKeys.feedback.all, "admin", filters ?? {}] as const,
  },
  terms: {
    all: ["terms"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.terms.all, "list", filters ?? {}] as const,
    available: () => [...queryKeys.terms.all, "available"] as const,
  },
  milestones: {
    all: ["milestones"] as const,
    lists: () => [...queryKeys.milestones.all, "list"] as const,
    list: (filters?: QueryFilters) =>
      [...queryKeys.milestones.lists(), filters ?? {}] as const,
    detail: (milestoneId: number) =>
      [...queryKeys.milestones.all, "detail", milestoneId] as const,
    group: (groupId: number) =>
      [...queryKeys.milestones.all, "groups", groupId] as const,
    submissions: (milestoneId: number) =>
      [...queryKeys.milestones.all, "submissions", "milestones", milestoneId] as const,
    submissionsByGroup: (groupId: number) =>
      [...queryKeys.milestones.all, "submissions", "groups", groupId] as const,
    instructorSubmissions: (filters?: QueryFilters) =>
      [...queryKeys.milestones.all, "instructor-submissions", filters ?? {}] as const,
    grades: (groupId: number) =>
      [...queryKeys.milestones.all, "grades", "groups", groupId] as const,
    gradeForSubmission: (submissionId: number) =>
      [...queryKeys.milestones.all, "grades", "submissions", submissionId] as const,
    averageGrade: (groupId: number) =>
      [...queryKeys.milestones.all, "average-grade", groupId] as const,
  },
  rooms: {
    all: ["rooms"] as const,
    list: (scope: string) => [...queryKeys.rooms.all, "list", scope] as const,
    week: (scope: string, roomId: number, weekStart: string) =>
      [...queryKeys.rooms.all, "week", scope, roomId, weekStart] as const,
    template: () => [...queryKeys.rooms.all, "template"] as const,
  },
} as const;
