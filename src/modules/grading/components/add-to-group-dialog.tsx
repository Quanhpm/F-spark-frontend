"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { ContributionShareField, MAX_GROUP_MEMBERS, parsePercent } from "@/modules/groups";
import { ActionConfirmDialog, Button, TextInput } from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import { useAddMembersAsHead, useGroupGradedMilestones, useHeadGroups } from "../hooks";
import type { CourseHeadScope, HeadGroupDto, HeadGroupMembershipDto, UngroupedStudentDto } from "../types";

const shareKey = (studentId: number, milestoneId: number) => `${studentId}-${milestoneId}`;

/** Puts the chosen students into a group with room; a graded group needs their share of each grade. */
export function AddToGroupDialog({
  courseCode,
  onAdded,
  onClose,
  students,
  term,
}: CourseHeadScope & {
  onAdded: (group: HeadGroupMembershipDto) => void;
  onClose: () => void;
  students: UngroupedStudentDto[];
}) {
  const addMutation = useAddMembersAsHead();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [group, setGroup] = useState<HeadGroupDto | null>(null);
  const [percents, setPercents] = useState<Record<string, string>>({});
  const groupsQuery = useHeadGroups({ courseCode, filter: "ALL", search: debouncedSearch || undefined, term });
  const milestonesQuery = useGroupGradedMilestones(group?.id ?? null);
  const groups = [...new Map(
    groupsQuery.data?.pages.flatMap((page) => page.data.content).map((item) => [item.id, item]),
  ).values()];
  const milestones = group ? milestonesQuery.data?.data : undefined;
  const shares = students.flatMap((student) => (milestones ?? []).map((milestone) => ({
    contributionPercent: parsePercent(percents[shareKey(student.studentId, milestone.milestoneId)] ?? ""),
    milestoneId: milestone.milestoneId,
    studentId: student.studentId,
  })));
  const isReady = milestones !== undefined && !milestonesQuery.isFetching
    && shares.every((share) => share.contributionPercent !== null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  async function add() {
    if (!group) return;
    try {
      const response = await addMutation.mutateAsync({
        groupId: group.id,
        shares: shares.map((share) => ({ ...share, contributionPercent: share.contributionPercent ?? 0 })),
        studentIds: students.map((student) => student.studentId),
      });
      onAdded(response.data);
    } catch (error) {
      // The group may have been graded in the meantime.
      void milestonesQuery.refetch();
      throw error;
    }
  }

  return (
    <ActionConfirmDialog
      confirmDisabled={!isReady}
      confirmLabel="Add to group"
      description={`${students.map((student) => student.fullName).join(", ")}. They join at once and are notified, as are the group's leader and instructor.`}
      onClose={onClose}
      onConfirm={add}
      pendingLabel="Adding..."
      title={`Add ${students.length === 1 ? "1 student" : `${students.length} students`} to a group`}
      tone="default"
    >
      <TextInput
        aria-label="Search groups to add to"
        icon={<Search size={16} />}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Group, project, student or lecturer..."
        shellClassName="h-10!"
        value={search}
      />
      {groupsQuery.isLoading ? (
        <p className="m-0 text-sm text-muted">Loading groups...</p>
      ) : groupsQuery.isError && groups.length === 0 ? (
        <p className="m-0 text-sm text-red-700">
          {groupsQuery.error instanceof ApiError ? groupsQuery.error.message : "Unable to load the groups."}
        </p>
      ) : groups.length === 0 ? (
        <p className="m-0 text-sm text-muted">No group matches your search.</p>
      ) : (
        <div
          aria-label="Groups"
          className="grid max-h-[240px] divide-y divide-border overflow-y-auto rounded-xl border border-border"
          role="radiogroup"
        >
          {groups.map((item) => {
            const hasRoom = item.members.length + students.length <= MAX_GROUP_MEMBERS;
            return (
              <label
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-3 py-2.5",
                  hasRoom ? "cursor-pointer hover:bg-background" : "opacity-55",
                  group?.id === item.id && "bg-[#fff3ed] hover:bg-[#fff3ed]",
                )}
                key={item.id}
              >
                <input
                  aria-label={`${item.groupNo}. ${item.name}`}
                  checked={group?.id === item.id}
                  className="mt-0.5 size-4 shrink-0 accent-brand-primary"
                  disabled={!hasRoom}
                  name="head-add-to-group"
                  onChange={() => setGroup(item)}
                  type="radio"
                />
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-sm font-semibold break-words text-foreground">{item.groupNo}. {item.name}</span>
                  <span className="text-xs text-muted">{item.instructorCode ?? "No instructor"}</span>
                </span>
                <span className="text-xs whitespace-nowrap text-muted">
                  {item.members.length}/{MAX_GROUP_MEMBERS}{!hasRoom && " · No room"}
                </span>
              </label>
            );
          })}
          {groupsQuery.hasNextPage && (
            <Button
              className="rounded-none border-0"
              disabled={groupsQuery.isFetchingNextPage}
              onClick={() => void groupsQuery.fetchNextPage()}
              size="sm"
              variant="ghost"
            >
              {groupsQuery.isFetchingNextPage ? "Loading..." : "Show more groups"}
            </Button>
          )}
        </div>
      )}

      {group && milestonesQuery.isLoading && (
        <p className="m-0 text-sm text-muted">Checking the grades of {group.name}...</p>
      )}
      {group && milestonesQuery.isError && !milestonesQuery.isFetching && (
        <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Unable to check the grades of {group.name}.{" "}
          <button className="font-semibold underline" onClick={() => void milestonesQuery.refetch()} type="button">Try again</button>
        </p>
      )}
      {group && milestones && milestones.length > 0 && (
        <div className="grid gap-3">
          <p className="m-0 text-sm leading-relaxed text-muted">
            {group.name} is already graded for {milestones.length === 1 ? "this checkpoint" : "these checkpoints"}. Enter
            each student&apos;s contribution: their score is the group score × this percentage, before any moderation. The
            other members&apos; scores stay the same.
          </p>
          {students.map((student) => (
            <section aria-label={`Contributions of ${student.fullName}`} className="grid gap-2" key={student.studentId}>
              <h3 className="m-0 text-sm font-bold break-words text-foreground">{student.fullName}</h3>
              {milestones.map((milestone) => {
                const key = shareKey(student.studentId, milestone.milestoneId);
                return (
                  <ContributionShareField
                    groupScore={milestone.groupScore}
                    key={key}
                    maxScore={milestone.maxScore}
                    onChange={(value) => setPercents((current) => ({ ...current, [key]: value }))}
                    studentName={student.fullName}
                    title={milestone.title}
                    value={percents[key] ?? ""}
                  />
                );
              })}
            </section>
          ))}
        </div>
      )}
    </ActionConfirmDialog>
  );
}
