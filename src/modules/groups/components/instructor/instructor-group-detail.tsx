"use client";

import { CalendarClock, MousePointerClick, ShieldCheck, UserCheck } from "lucide-react";

import { Badge, Button, EmptyState, ResponsiveDialog } from "@/shared/components";

import { MAX_GROUP_MEMBERS } from "../../types";
import type { InstructorGroupBoardItemDto } from "../../types/instructor-groups.types";
import { getGroupMentors } from "../../utils/group-mentors";
import { ProjectDescription, groupSubtitle } from "../student/discover-group-shared";
import { AssignmentBadges, getGroupLeaderName } from "./instructor-group-row";

type GroupActionProps = {
  group: InstructorGroupBoardItemDto;
  isClaiming: boolean;
  /** Whether the instructor already supervises as many groups of this course as their quota allows. */
  isQuotaReached: (group: InstructorGroupBoardItemDto) => boolean;
  onClaim: (group: InstructorGroupBoardItemDto) => void;
  onViewMeetings: (group: InstructorGroupBoardItemDto) => void;
};

/** Facts, project and members of a board group, shared by the side panel and the modal. */
export function InstructorGroupDetailBody({
  group,
}: {
  group: InstructorGroupBoardItemDto;
}) {
  const mentors = getGroupMentors(group)
    .map((item) => item.mentor.fullName)
    .join(", ");
  const facts: Array<[string, string]> = [
    ["Leader", getGroupLeaderName(group) ?? "-"],
    ["Members", `${group.memberCount}/${MAX_GROUP_MEMBERS}`],
    ["Mentor", mentors || "Not assigned"],
    [
      "Instructor",
      group.instructorName
        ? `${group.instructorName}${group.instructorCode ? ` (${group.instructorCode})` : ""}`
        : "Not assigned",
    ],
    [
      "Registered instructor",
      group.registeredMe
        ? "You"
        : group.registeredInstructorCode
          ? `${group.registeredInstructorName ?? ""} (${group.registeredInstructorCode})`
          : "None",
    ],
    ["Research domain", group.researchDomain || "Not provided"],
  ];

  return (
    <div className="grid gap-4">
      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border bg-background p-4 max-[340px]:grid-cols-1">
        {facts.map(([label, value]) => (
          <div className="min-w-0" key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="m-0 break-words text-sm font-medium text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-bold text-foreground">Project</h3>
        <p className="m-0 break-words text-sm font-medium text-foreground">
          {group.projectName || "No project name yet."}
        </p>
        <ProjectDescription
          text={group.ideaDescription || "No idea description yet."}
        />
      </section>

      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-bold text-foreground">
          Members ({group.members.length})
        </h3>
        {group.members.length === 0 ? (
          <p className="m-0 text-sm text-muted">This group has no members.</p>
        ) : (
          <ul className="m-0 grid list-none divide-y divide-border rounded-xl border border-border p-0">
            {group.members.map((member) => (
              <li className="grid min-w-0 gap-0.5 px-3 py-2" key={member.studentId}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate text-sm font-semibold text-foreground">
                    {member.fullName}
                  </span>
                  {member.role === "LEADER" && (
                    <Badge size="sm" tone="brand">
                      Leader
                    </Badge>
                  )}
                </span>
                <span className="break-all text-xs text-muted">
                  {member.studentCode}
                  {member.email ? ` · ${member.email}` : ""}
                </span>
                {(member.className || member.major) && (
                  <span className="break-words text-xs text-muted">
                    {[member.className, member.major].filter(Boolean).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Claim, meeting reports, or who supervises the group; pinned at the bottom. */
export function InstructorGroupActions({
  group,
  isClaiming,
  isQuotaReached,
  onClaim,
  onViewMeetings,
}: GroupActionProps) {
  if (group.assignmentState === "AVAILABLE" && isQuotaReached(group)) {
    return (
      <p className="m-0 w-full text-sm text-muted">
        You have reached your quota of {group.courseCode} groups. The head of subject can still assign this group to you.
      </p>
    );
  }

  if (group.assignmentState === "AVAILABLE") {
    return (
      <Button
        className="w-full"
        disabled={isClaiming}
        icon={<UserCheck size={16} />}
        onClick={() => onClaim(group)}
      >
        {isClaiming ? "Claiming..." : "Claim this group"}
      </Button>
    );
  }

  if (group.assignmentState === "MINE") {
    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-3 max-[480px]:grid">
        <span className="inline-flex min-w-0 items-center gap-2 text-sm text-foreground">
          <ShieldCheck className="shrink-0 text-brand-primary" size={17} />
          You are responsible for this group.
        </span>
        <Button
          icon={<CalendarClock size={15} />}
          onClick={() => onViewMeetings(group)}
          variant="secondary"
        >
          View meeting reports
        </Button>
      </div>
    );
  }

  return (
    <p className="m-0 w-full text-sm text-muted">
      Supervised by{" "}
      <span className="font-semibold text-foreground">
        {group.instructorName || "another instructor"}
      </span>
      {group.instructorCode ? ` (${group.instructorCode})` : ""}.
    </p>
  );
}

/** The right-hand panel of the board on wide screens. */
export function InstructorGroupDetailPanel({
  group,
  ...actions
}: Omit<GroupActionProps, "group"> & { group: InstructorGroupBoardItemDto | null }) {
  if (!group) {
    return (
      <div className="grid h-full min-h-[320px] place-items-center p-6">
        <EmptyState
          className="border-0 bg-transparent shadow-none"
          description="Pick a group from the list to see its members and claim it."
          icon={<MousePointerClick size={22} />}
          title="Select a group"
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-gutter:stable]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="m-0 break-words text-xl leading-tight font-bold text-foreground">
              {group.name}
            </h2>
            <p className="m-0 mt-1 text-sm text-muted">{groupSubtitle(group)}</p>
          </div>
          <AssignmentBadges group={group} />
        </div>
        <InstructorGroupDetailBody group={group} />
      </div>
      <div className="shrink-0 border-t border-border bg-surface p-4">
        <InstructorGroupActions group={group} {...actions} />
      </div>
    </div>
  );
}

/** Group details on narrow screens; the action stays pinned to the bottom. */
export function InstructorGroupDetailModal({
  group,
  onClose,
  ...actions
}: GroupActionProps & { onClose: () => void }) {
  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[720px]"
      closeLabel="Close group details"
      description={
        <span className="flex flex-wrap items-center gap-2">
          {groupSubtitle(group)}
          <AssignmentBadges group={group} />
        </span>
      }
      footer={<InstructorGroupActions group={group} {...actions} />}
      mobileMode="fullscreen"
      onClose={onClose}
      title={group.name}
    >
      <InstructorGroupDetailBody group={group} />
    </ResponsiveDialog>
  );
}
