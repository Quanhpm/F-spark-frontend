"use client";

import { cn } from "@/shared/lib";

import { useRecruitmentRoles } from "../../hooks";
import type { GroupSummaryDto } from "../../types";
import {
  GroupStatusBadge,
  MemberDots,
  getGroupAvailability,
} from "./discover-group-shared";

type DiscoverGroupCardProps = {
  active?: boolean;
  group: GroupSummaryDto;
  onClick: (groupId: number) => void;
  requested?: boolean;
};

const VISIBLE_ROLES = 2;

/** One compact, two-line row of the Discover Groups list. */
export function DiscoverGroupCard({
  active = false,
  group,
  onClick,
  requested = false,
}: DiscoverGroupCardProps) {
  const recruitmentRolesQuery = useRecruitmentRoles();
  const rolesByCode = new Map(
    (recruitmentRolesQuery.data?.data ?? []).map((role) => [role.code, role]),
  );
  const roleNames = group.recruitmentNeeds.map((need) => {
    const role = rolesByCode.get(need.role);
    return role?.displayNameEn || need.displayNameEn || role?.displayNameVi || need.role;
  });
  const hiddenRoles = roleNames.length - VISIBLE_ROLES;
  const availability = getGroupAvailability(group);

  return (
    <div
      aria-label={`${group.name}, group ${group.groupNo}`}
      aria-pressed={active}
      className={cn(
        "grid cursor-pointer gap-1 border-l-[3px] px-3.5 py-2.5 text-left transition-colors outline-none focus-visible:bg-brand-primary/[0.06]",
        active
          ? "border-l-brand-primary bg-brand-primary/[0.06]"
          : "border-l-transparent hover:bg-background",
        availability.kind !== "open" && !active && "opacity-70",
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
          <GroupStatusBadge availability={availability} requested={requested} />
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
        <span className="min-w-0 max-w-[45%] shrink-0 truncate">
          {group.leaderName ?? "No leader"}
        </span>
        <span aria-hidden="true">·</span>
        <MemberDots count={group.memberCount} />
        {roleNames.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span
              className="min-w-0 flex-1 truncate"
              title={roleNames.join(", ")}
            >
              {roleNames.slice(0, VISIBLE_ROLES).join(", ")}
              {hiddenRoles > 0 && ` +${hiddenRoles}`}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
