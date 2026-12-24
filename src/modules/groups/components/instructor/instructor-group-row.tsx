"use client";

import { Lock } from "lucide-react";

import { Badge } from "@/shared/components";
import { cn } from "@/shared/lib";

import type { InstructorGroupBoardItemDto } from "../../types/instructor-groups.types";
import { MemberDots } from "../student/discover-group-shared";

export function getGroupLeaderName(group: InstructorGroupBoardItemDto) {
  return group.members.find((member) => member.role === "LEADER")?.fullName ?? null;
}

/** Available, My group or Assigned, plus Locked when membership is locked. */
export function AssignmentBadges({ group }: { group: InstructorGroupBoardItemDto }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      {group.isLock && (
        <Badge size="sm" tone="warning">
          <Lock aria-hidden="true" size={11} /> Locked
        </Badge>
      )}
      {group.assignmentState === "AVAILABLE" ? (
        <Badge size="sm" tone="success">
          Available
        </Badge>
      ) : group.assignmentState === "MINE" ? (
        <Badge size="sm" tone="brand">
          My group
        </Badge>
      ) : (
        <Badge size="sm" tone="neutral">
          Assigned
        </Badge>
      )}
    </span>
  );
}

type InstructorGroupRowProps = {
  active?: boolean;
  group: InstructorGroupBoardItemDto;
  onClick: (groupId: number) => void;
};

/** One compact, two-line row of the instructor group board. */
export function InstructorGroupRow({
  active = false,
  group,
  onClick,
}: InstructorGroupRowProps) {
  const leaderName = getGroupLeaderName(group);
  const details = [
    group.projectName,
    leaderName,
    group.assignmentState === "OTHER" ? group.instructorName : null,
  ].filter(Boolean);

  return (
    <div
      aria-label={`${group.name}, group ${group.groupNo}`}
      aria-pressed={active}
      className={cn(
        "grid cursor-pointer gap-1 border-l-[3px] px-3.5 py-2.5 text-left transition-colors outline-none focus-visible:bg-brand-primary/[0.06]",
        active
          ? "border-l-brand-primary bg-brand-primary/[0.06]"
          : "border-l-transparent hover:bg-background",
      )}
      onClick={() => onClick(group.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick(group.id);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="flex min-w-0 items-center gap-2">
        <h3 className="m-0 min-w-0 truncate text-sm font-bold text-foreground">
          {group.name}
        </h3>
        <span className="shrink-0 text-xs text-muted">#{group.groupNo}</span>
        <span className="shrink-0 rounded-md bg-background px-1.5 py-0.5 text-[11px] font-semibold text-muted">
          {group.courseCode}
        </span>
        <span className="ml-auto shrink-0">
          <AssignmentBadges group={group} />
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
        <MemberDots count={group.memberCount} />
        {group.registeredInstructorCode && (
          <span className={cn("shrink-0 font-semibold", group.registeredMe && "text-brand-primary")}>
            {group.registeredMe ? "Registered you" : `Registered ${group.registeredInstructorCode}`}
          </span>
        )}
        {details.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="min-w-0 flex-1 truncate">{details.join(" · ")}</span>
          </>
        )}
      </div>
    </div>
  );
}
