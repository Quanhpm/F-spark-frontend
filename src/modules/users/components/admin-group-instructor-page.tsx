"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  BookOpen,
  Crown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileImage,
  GraduationCap,
  Loader2,
  Lock,
  LockOpen,
  Pencil,
  Search,
  Trash2,
  UserRoundPlus,
  UserRoundX,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

import {
  type AdminGroupStatusFilter,
  type GroupMentorDto,
  type GroupMemberDto,
  getGroupMentors,
  useAssignGroupInstructor,
  useAssignGroupMentor,
  useAdminGroups,
  useDeleteAdminGroup,
  useGroup,
  useMembershipLocks,
  useRemoveMember,
  useSetMembershipLockException,
  useTransferLeadership,
  useUnassignGroupInstructor,
  useUnassignGroupMentor,
} from "@/modules/groups";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  LoadingState,
  PageHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";
import type { UserRole } from "@/shared/types";

import { useAdminUsers } from "../hooks/use-admin-users";
import type { AdminUserSummaryDto } from "../types";
import { MembershipLockCard } from "./membership-lock-card";

const PEOPLE_SEARCH_PAGE_SIZE = 20;
const GROUP_PAGE_SIZE = 10;
const pageClassName = "grid min-w-0 gap-6";
const filterClassName =
  "grid grid-cols-[minmax(220px,1fr)_auto] items-end gap-3 max-[760px]:grid-cols-[minmax(0,1fr)]";
const skeletonLineClassName = "h-3 animate-pulse rounded-full bg-border";

const GROUP_STATUS_FILTERS: Array<{
  label: string;
  value: AdminGroupStatusFilter;
}> = [
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "All", value: "ALL" },
];

type PaginationItem = number | "start-ellipsis" | "end-ellipsis";

function getPaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }
  if (currentPage <= 3) {
    return [0, 1, 2, 3, 4, "end-ellipsis", totalPages - 1];
  }
  if (currentPage >= totalPages - 4) {
    return [
      0,
      "start-ellipsis",
      totalPages - 5,
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
    ];
  }
  return [
    0,
    "start-ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "end-ellipsis",
    totalPages - 1,
  ];
}

type AppliedFilters = {
  groupSearch: string;
};

type RowFeedback = {
  message: string;
  tone: "error" | "success";
};

type PendingUnassignment = {
  groupId: number;
  groupName: string;
  personName: string;
  role: "instructor" | "mentor";
  mentorAccountId?: number;
};

type PendingGroupDeletion = {
  courseCode: string;
  groupId: number;
  groupName: string;
  groupNo: string;
  memberCount: number;
  term: string;
};

function optional(value: string) {
  const trimmed = value.trim();
  return trimmed || undefined;
}

function getPersonInitials(name: string | null | undefined, fallback: string) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return fallback.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getLoadErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to load groups or active instructors/mentors. Please try again.";
}

function getMutationErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to complete this group change. Please try again.";
}

function getUserDisplayName(user: AdminUserSummaryDto) {
  return user.fullName ?? user.email;
}

function getRoleLabel(role: Extract<UserRole, "INSTRUCTOR" | "MENTOR">) {
  return role === "INSTRUCTOR" ? "instructor" : "mentor";
}

type UserSearchComboboxProps = {
  ariaLabel: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  placeholder: string;
  role: Extract<UserRole, "INSTRUCTOR" | "MENTOR">;
  value: string;
  excludedUserIds?: number[];
};

function UserSearchCombobox({
  ariaLabel,
  disabled = false,
  onChange,
  placeholder,
  role,
  value,
  excludedUserIds = [],
}: UserSearchComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUserSummaryDto | null>(
    null,
  );
  const roleLabel = getRoleLabel(role);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  const usersQuery = useAdminUsers(
    {
      page: 0,
      role,
      search: optional(debouncedSearch),
      size: PEOPLE_SEARCH_PAGE_SIZE,
      status: "ACTIVE",
    },
    { enabled: isOpen && !disabled },
  );
  const users = (usersQuery.data?.data.content ?? []).filter(
    (user) => !excludedUserIds.includes(user.id),
  );
  const effectiveSelectedUser =
    selectedUser && value === String(selectedUser.id) ? selectedUser : null;

  function handleSelect(user: AdminUserSummaryDto) {
    setSelectedUser(user);
    onChange(String(user.id));
    setSearch("");
    setIsOpen(false);
  }

  function handleClear() {
    setSelectedUser(null);
    onChange("");
    setSearch("");
  }

  return (
    <div
      className="relative min-w-0"
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <div
        className={cn(
          "flex min-h-11 min-w-0 items-center rounded-xl border border-border bg-surface text-sm transition-[border-color,box-shadow]",
          isOpen && "border-brand-secondary shadow-[0_0_0_4px_rgba(237,161,47,0.12)]",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <button
          aria-expanded={isOpen}
          aria-label={ariaLabel}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 px-3 text-left text-foreground outline-none"
          disabled={disabled}
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          <span
            className={cn(
              "min-w-0 truncate",
              !selectedUser && !value && "text-muted",
            )}
          >
            {effectiveSelectedUser
              ? `${getUserDisplayName(effectiveSelectedUser)} (${effectiveSelectedUser.code ?? "-"})`
              : value
                ? `Selected #${value}`
                : placeholder}
          </span>
          <ChevronDown className="shrink-0 text-muted" size={16} />
        </button>
        {value && !disabled && (
          <button
            aria-label={`Clear selected ${roleLabel}`}
            className="mr-2 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground"
            onClick={handleClear}
            type="button"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-40 mt-2 grid max-h-80 w-full min-w-[280px] overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          <div className="border-b border-border p-2">
            <TextInput
              autoFocus
              className="text-sm"
              icon={<Search size={15} />}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${roleLabel} by name, code, email`}
              shellClassName="h-10"
              value={search}
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {usersQuery.isLoading ? (
              <div className="flex items-center gap-2 px-3 py-3 text-sm text-muted">
                <Loader2 className="animate-spin" size={16} />
                Searching active {roleLabel}s...
              </div>
            ) : usersQuery.isError ? (
              <div className="px-3 py-3 text-sm text-red-700">
                Unable to load active {roleLabel}s.
              </div>
            ) : users.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted">
                No active {roleLabel}s found.
              </div>
            ) : (
              users.map((user) => (
                <button
                  className={cn(
                    "grid w-full min-w-0 gap-1 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-background",
                    value === String(user.id) && "bg-background",
                  )}
                  key={user.id}
                  onClick={() => handleSelect(user)}
                  type="button"
                >
                  <span className="min-w-0 truncate font-semibold text-foreground">
                    {getUserDisplayName(user)}
                  </span>
                  <span className="min-w-0 truncate text-xs text-muted">
                    {user.code ?? "No code"} · {user.email}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AssignmentResultsSkeleton({ rowCount }: { rowCount: number }) {
  const visibleCardCount = Math.min(Math.max(1, rowCount), 6);

  return (
    <div
      aria-busy="true"
      aria-label="Saving group assignment"
      className="grid min-w-0 grid-cols-2 gap-4 max-[980px]:grid-cols-1"
    >
      <span className="sr-only" role="status">
        Saving assignment and refreshing groups
      </span>
      {Array.from({ length: visibleCardCount }, (_, cardIndex) => (
        <Card className="overflow-visible" key={`assignment-card-${cardIndex}`}>
          <CardContent className="grid animate-pulse gap-5">
            <div className="flex items-start justify-between gap-4">
              <div className="grid flex-1 gap-2">
                <div className={cn(skeletonLineClassName, "h-5 w-2/3")} />
                <div className={cn(skeletonLineClassName, "w-1/3")} />
              </div>
              <div className={cn(skeletonLineClassName, "h-7 w-20")} />
            </div>
            <div className="grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
              {[0, 1].map((section) => (
                <div
                  className="grid gap-3 rounded-2xl border border-border bg-background p-4"
                  key={section}
                >
                  <div className={cn(skeletonLineClassName, "w-24")} />
                  <div className={cn(skeletonLineClassName, "h-5 w-1/2")} />
                  <div className={cn(skeletonLineClassName, "h-11 w-full rounded-xl")} />
                  <div className={cn(skeletonLineClassName, "h-10 w-full rounded-xl")} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

type AssignmentPanelProps = {
  blockedReason?: string;
  currentCode?: string | null;
  currentName?: string | null;
  disabled: boolean;
  groupName: string;
  isSameSelection: boolean;
  onAssign: () => Promise<boolean>;
  onChange: (value: string) => void;
  onUnassign?: () => void;
  pending: boolean;
  role: Extract<UserRole, "INSTRUCTOR" | "MENTOR">;
  value: string;
};

function AssignmentPanel({
  blockedReason,
  currentCode,
  currentName,
  disabled,
  groupName,
  isSameSelection,
  onAssign,
  onChange,
  onUnassign,
  pending,
  role,
  value,
}: AssignmentPanelProps) {
  const isInstructor = role === "INSTRUCTOR";
  const roleLabel = isInstructor ? "Instructor" : "Mentor";
  const hasCurrentAssignment = Boolean(currentName || currentCode);
  const [isEditing, setIsEditing] = useState(false);
  const displayName =
    currentName ?? `No ${roleLabel.toLowerCase()} assigned`;

  async function handleSave() {
    if (await onAssign()) setIsEditing(false);
  }

  function handleCancel() {
    onChange("");
    setIsEditing(false);
  }

  return (
    <section className="grid h-full min-w-0 content-start gap-4 rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
            isInstructor
              ? "bg-orange-100 text-brand-primary"
              : "bg-amber-100 text-amber-800",
          )}
        >
          {isInstructor ? <GraduationCap size={20} /> : <BookOpen size={20} />}
        </span>
        <div className="grid min-w-0 gap-0.5">
          <span className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
            {roleLabel}
          </span>
          <span className="text-sm font-semibold text-foreground">
            Current assignment
          </span>
        </div>
      </div>

      <div
        className={cn(
          "grid min-h-24 min-w-0 gap-3 rounded-xl border p-3",
          hasCurrentAssignment
            ? "border-border bg-surface"
            : "border-dashed border-border bg-surface/50",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold",
              hasCurrentAssignment
                ? isInstructor
                  ? "bg-orange-100 text-brand-primary"
                  : "bg-amber-100 text-amber-800"
                : "bg-border text-muted",
            )}
          >
            {getPersonInitials(currentName, roleLabel)}
          </span>
          <div className="grid min-w-0 flex-1 gap-1">
            <span
              className={cn(
                "line-clamp-2 break-words text-sm leading-5",
                hasCurrentAssignment
                  ? "font-semibold text-foreground"
                  : "text-muted",
              )}
              title={currentName ?? undefined}
            >
              {displayName}
            </span>
            {currentCode && (
              <span className="break-all text-xs text-muted">{currentCode}</span>
            )}
          </div>
        </div>

        {!isEditing && (
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={disabled || Boolean(blockedReason)}
              icon={
                hasCurrentAssignment ? (
                  <Pencil size={14} />
                ) : (
                  <UserRoundPlus size={14} />
                )
              }
              onClick={() => setIsEditing(true)}
              size="sm"
              variant="primary"
            >
              {hasCurrentAssignment
                ? "Change"
                : `Assign ${roleLabel.toLowerCase()}`}
            </Button>
            {hasCurrentAssignment && onUnassign && (
              <Button
                disabled={disabled}
                icon={<UserRoundX size={14} />}
                onClick={onUnassign}
                size="sm"
                variant="danger"
              >
                Unassign
              </Button>
            )}
          </div>
        )}
      </div>

      {isEditing && (
        <div className="grid gap-2 rounded-xl border border-orange-100 bg-orange-50/50 p-3">
          <UserSearchCombobox
            ariaLabel={`New ${roleLabel.toLowerCase()} for ${groupName}`}
            disabled={disabled || Boolean(blockedReason)}
            onChange={onChange}
            placeholder={`Search active ${roleLabel.toLowerCase()}`}
            role={role}
            value={value}
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={disabled}
              onClick={handleCancel}
              size="sm"
              variant="secondary"
            >
              Cancel
            </Button>
            <Button
              disabled={
                disabled || Boolean(blockedReason) || !value || isSameSelection
              }
              onClick={handleSave}
              size="sm"
              variant="primary"
            >
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

type MentorAssignmentPanelProps = {
  assignments: GroupMentorDto[];
  blockedReason?: string;
  disabled: boolean;
  onAdd: () => Promise<boolean>;
  onChange: (value: string) => void;
  onRemove: (assignment: GroupMentorDto) => void;
  pending: boolean;
  value: string;
};

function MentorAssignmentPanel({
  assignments,
  blockedReason,
  disabled,
  onAdd,
  onChange,
  onRemove,
  pending,
  value,
}: MentorAssignmentPanelProps) {
  const atLimit = assignments.length >= 2;

  return (
    <section className="grid h-full min-w-0 content-start gap-4 rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <BookOpen size={20} />
        </span>
        <div className="grid min-w-0 gap-0.5">
          <span className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
            Mentors
          </span>
          <span className="text-sm font-semibold text-foreground">
            {assignments.length}/2 assigned
          </span>
        </div>
      </div>

      <div className="grid gap-2">
        {assignments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/50 p-3 text-sm text-muted">
            No mentor assigned
          </div>
        ) : (
          assignments.map((assignment) => (
            <div
              className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3"
              key={assignment.accountId ?? assignment.mentor.id}
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                {getPersonInitials(assignment.mentor.fullName, "ME")}
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate text-sm font-semibold text-foreground">
                  {assignment.mentor.fullName}
                </span>
                <span className="truncate text-xs text-muted">
                  {assignment.mentor.mentorCode || assignment.mentor.email}
                  {assignment.mentor.status !== "ACTIVE" ? " · Inactive" : ""}
                </span>
              </div>
              {assignment.accountId != null && (
                <Button
                  aria-label={`Remove ${assignment.mentor.fullName}`}
                  disabled={disabled || pending}
                  icon={<UserRoundX size={15} />}
                  onClick={() => onRemove(assignment)}
                  size="sm"
                  variant="danger"
                >
                  Remove
                </Button>
              )}
            </div>
          ))
        )}
      </div>

      <UserSearchCombobox
        ariaLabel="Choose mentor"
        disabled={disabled || pending || atLimit || Boolean(blockedReason)}
        excludedUserIds={assignments.flatMap((item) =>
          item.accountId == null ? [] : [item.accountId],
        )}
        onChange={onChange}
        placeholder={atLimit ? "Maximum 2 mentors assigned" : "Choose active mentor"}
        role="MENTOR"
        value={value}
      />
      <Button
        disabled={disabled || pending || atLimit || Boolean(blockedReason) || !value}
        icon={pending ? <Loader2 className="animate-spin" size={16} /> : <UserRoundPlus size={16} />}
        onClick={() => void onAdd()}
        size="sm"
      >
        {pending ? "Adding..." : "Add mentor"}
      </Button>
      {atLimit && (
        <p className="m-0 text-xs text-muted">A group can have at most 2 mentors.</p>
      )}
    </section>
  );
}

function GroupMembersDialog({
  groupId,
  onClose,
  onGroupDeleted,
}: {
  groupId: number;
  onClose: () => void;
  onGroupDeleted: () => void;
}) {
  const groupQuery = useGroup(groupId);
  const group = groupQuery.data?.data;
  const removeMemberMutation = useRemoveMember();
  const transferLeadershipMutation = useTransferLeadership();
  const [pendingMember, setPendingMember] = useState<GroupMemberDto | null>(null);
  const [pendingLeader, setPendingLeader] = useState<GroupMemberDto | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  async function handleConfirmRemove() {
    if (!pendingMember || !group) return;

    const deletesGroup = group.members.length === 1;
    setMutationError(null);
    try {
      await removeMemberMutation.mutateAsync({
        groupId,
        studentId: pendingMember.studentId,
      });
      setPendingMember(null);
      if (deletesGroup) {
        onGroupDeleted();
        return;
      }
      await groupQuery.refetch();
    } catch (error) {
      setPendingMember(null);
      setMutationError(getMutationErrorMessage(error));
    }
  }

  async function handleConfirmLeader() {
    if (!pendingLeader || !group) return;

    setMutationError(null);
    try {
      await transferLeadershipMutation.mutateAsync({
        groupId,
        payload: { studentId: pendingLeader.studentId },
      });
      setPendingLeader(null);
      await groupQuery.refetch();
    } catch (error) {
      setPendingLeader(null);
      setMutationError(getMutationErrorMessage(error));
    }
  }

  const isChangingMembership =
    removeMemberMutation.isPending || transferLeadershipMutation.isPending;

  return (
    <>
      <ResponsiveDialog
        className="min-[761px]:max-w-[720px]"
        closeLabel="Close group members"
        closeOnBackdrop={!pendingMember && !pendingLeader && !isChangingMembership}
        closeOnEscape={!pendingMember && !pendingLeader && !isChangingMembership}
        description={
          group
            ? `Group ${group.groupNo} · ${group.term} · ${group.courseCode}`
            : "Review the students currently belonging to this group."
        }
        mobileMode="fullscreen"
        onClose={() => {
          if (!pendingMember && !pendingLeader && !isChangingMembership) onClose();
        }}
        title={group?.name ?? "Group members"}
      >
        {mutationError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {mutationError}
          </div>
        )}
        {groupQuery.isLoading ? (
          <LoadingState title="Loading group members" />
        ) : groupQuery.isError ? (
          <EmptyState
            className="min-h-52"
            description={getLoadErrorMessage(groupQuery.error)}
            title="Unable to load group members"
          />
        ) : !group ? (
          <EmptyState
            className="min-h-52"
            description="The selected group could not be loaded."
            title="Group unavailable"
          />
        ) : group.members.length === 0 ? (
          <EmptyState
            className="min-h-52"
            description="This group currently has no active members."
            icon={<Users size={22} />}
            title="Empty group"
          />
        ) : (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div className="grid gap-0.5">
                <span className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
                  Current membership
                </span>
                <span className="text-sm text-foreground">
                  {group.members.length}{" "}
                  {group.members.length === 1 ? "student" : "students"}
                </span>
              </div>
              <Badge tone={group.status === "ACTIVE" ? "success" : "danger"}>
                {group.status === "ACTIVE" ? "Active" : "Inactive"}
              </Badge>
            </div>

            <div className="grid gap-3">
              {group.members.map((member) => {
                const isLeader = member.role === "LEADER";

                return (
                  <article
                    className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-4"
                    key={member.studentId}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-warm text-sm font-bold text-brand-primary"
                    >
                      {getPersonInitials(member.fullName, member.studentCode)}
                    </span>
                    <div className="grid min-w-0 flex-1 gap-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <strong className="break-words text-sm text-foreground">
                          {member.fullName}
                        </strong>
                        <Badge
                          icon={isLeader ? <Crown size={12} /> : undefined}
                          size="sm"
                          tone={isLeader ? "brand" : "neutral"}
                        >
                          {isLeader ? "Leader" : "Member"}
                        </Badge>
                      </div>
                      <span className="text-xs font-medium text-muted">
                        {member.studentCode}
                      </span>
                      <a
                        className="w-fit max-w-full break-all text-xs !text-brand-primary hover:underline"
                        href={`mailto:${member.email}`}
                      >
                        {member.email}
                      </a>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-2">
                      {!isLeader && (
                        <Button
                          disabled={isChangingMembership}
                          icon={<Crown size={15} />}
                          onClick={() => {
                            setMutationError(null);
                            setPendingLeader(member);
                          }}
                          size="sm"
                          variant="secondary"
                        >
                          Make leader
                        </Button>
                      )}
                      <Button
                        disabled={isChangingMembership}
                        icon={<UserRoundX size={15} />}
                        onClick={() => {
                          setMutationError(null);
                          setPendingMember(member);
                        }}
                        size="sm"
                        variant="danger"
                      >
                        Remove
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </ResponsiveDialog>

      {pendingMember && group && (
        <ResponsiveDialog
          closeLabel="Cancel member removal"
          closeOnBackdrop={!removeMemberMutation.isPending}
          closeOnEscape={!removeMemberMutation.isPending}
          description={`${pendingMember.fullName} · ${pendingMember.studentCode}`}
          footer={
            <>
              <Button
                disabled={removeMemberMutation.isPending}
                onClick={() => setPendingMember(null)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={removeMemberMutation.isPending}
                icon={<UserRoundX size={16} />}
                onClick={handleConfirmRemove}
                variant="danger"
              >
                {removeMemberMutation.isPending ? "Removing..." : "Remove member"}
              </Button>
            </>
          }
          onClose={() => {
            if (!removeMemberMutation.isPending) setPendingMember(null);
          }}
          title="Remove group member"
        >
          <p className="m-0 text-sm leading-6 text-muted">
            {group.members.length === 1
              ? "This is the last member. If the group has no academic data, the entire group will be permanently deleted."
              : pendingMember.role === "LEADER"
                ? "This member is the leader. The earliest remaining member will automatically become the new leader."
                : "This student will be removed from the group."}
          </p>
        </ResponsiveDialog>
      )}

      {pendingLeader && group && (
        <ResponsiveDialog
          closeLabel="Cancel leader change"
          closeOnBackdrop={!transferLeadershipMutation.isPending}
          closeOnEscape={!transferLeadershipMutation.isPending}
          description={`${pendingLeader.fullName} · ${pendingLeader.studentCode}`}
          footer={
            <>
              <Button
                disabled={transferLeadershipMutation.isPending}
                onClick={() => setPendingLeader(null)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={transferLeadershipMutation.isPending}
                icon={<Crown size={16} />}
                onClick={handleConfirmLeader}
              >
                {transferLeadershipMutation.isPending
                  ? "Updating..."
                  : "Make leader"}
              </Button>
            </>
          }
          onClose={() => {
            if (!transferLeadershipMutation.isPending) setPendingLeader(null);
          }}
          title="Change group leader?"
        >
          <p className="m-0 text-sm leading-6 text-muted">
            This student will become the group leader. Every other member will be changed to the member role.
          </p>
        </ResponsiveDialog>
      )}
    </>
  );
}

export function AdminGroupInstructorPage() {
  const router = useRouter();
  const [groupSearchInput, setGroupSearchInput] = useState("");
  const [groupStatus, setGroupStatus] =
    useState<AdminGroupStatusFilter>("ACTIVE");
  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({
    groupSearch: "",
  });
  const [groupPage, setGroupPage] = useState(0);
  const [selectedInstructorIds, setSelectedInstructorIds] = useState<
    Record<number, string>
  >({});
  const [selectedMentorIds, setSelectedMentorIds] = useState<
    Record<number, string>
  >({});
  const [assigningGroupId, setAssigningGroupId] = useState<number | null>(null);
  const [pendingUnassignment, setPendingUnassignment] =
    useState<PendingUnassignment | null>(null);
  const [pendingGroupDeletion, setPendingGroupDeletion] =
    useState<PendingGroupDeletion | null>(null);
  const [viewingGroupId, setViewingGroupId] = useState<number | null>(null);
  const [rowFeedback, setRowFeedback] = useState<
    Record<number, RowFeedback | undefined>
  >({});

  const groupsQuery = useAdminGroups({
    page: groupPage,
    search: optional(appliedFilters.groupSearch),
    size: GROUP_PAGE_SIZE,
    status: groupStatus,
  });
  const assignInstructorMutation = useAssignGroupInstructor();
  const assignMentorMutation = useAssignGroupMentor();
  const unassignInstructorMutation = useUnassignGroupInstructor();
  const unassignMentorMutation = useUnassignGroupMentor();
  const deleteGroupMutation = useDeleteAdminGroup();
  const exceptionMutation = useSetMembershipLockException();
  const locksQuery = useMembershipLocks();
  const lockedCourses = new Set(
    (locksQuery.data?.data ?? [])
      .filter((lock) => lock.locked)
      .map((lock) => `${lock.term} ${lock.courseCode}`.toUpperCase()),
  );
  const groupsPage = groupsQuery.data?.data;
  const groups = groupsPage?.content ?? [];
  const groupTotalPages = groupsPage?.totalPages ?? 0;
  const paginationItems = getPaginationItems(groupPage, groupTotalPages);

  function clearSelections() {
    setSelectedInstructorIds({});
    setSelectedMentorIds({});
    setRowFeedback({});
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedFilters({
      groupSearch: groupSearchInput.trim(),
    });
    setGroupPage(0);
    clearSelections();
  }

  function handleResetFilters() {
    setGroupSearchInput("");
    setAppliedFilters({ groupSearch: "" });
    setGroupStatus("ACTIVE");
    setGroupPage(0);
    clearSelections();
  }

  function handleStatusChange(status: AdminGroupStatusFilter) {
    setGroupStatus(status);
    setGroupPage(0);
    clearSelections();
  }

  function handleGroupPageChange(nextPage: number) {
    setGroupPage(nextPage);
    clearSelections();
  }

  function setFeedback(groupId: number, feedback: RowFeedback) {
    setRowFeedback((current) => ({ ...current, [groupId]: feedback }));
  }

  async function handleAssign(
    groupId: number,
    currentInstructorAccountId: number | null,
  ) {
    const instructorId = Number(selectedInstructorIds[groupId]);

    if (!Number.isInteger(instructorId) || instructorId < 1) {
      setFeedback(groupId, {
        message: "Choose an active instructor before assigning the group.",
        tone: "error",
      });
      return false;
    }

    if (instructorId === currentInstructorAccountId) {
      setFeedback(groupId, {
        message: "This instructor is already assigned to the group.",
        tone: "error",
      });
      return false;
    }

    setAssigningGroupId(groupId);
    setRowFeedback((current) => ({ ...current, [groupId]: undefined }));

    try {
      await assignInstructorMutation.mutateAsync({
        groupId,
        payload: { instructorId },
      });
      setSelectedInstructorIds((current) => ({ ...current, [groupId]: "" }));
      await groupsQuery.refetch();
      setFeedback(groupId, {
        message: "Instructor assignment saved.",
        tone: "success",
      });
      return true;
    } catch (mutationError) {
      setFeedback(groupId, {
        message: getMutationErrorMessage(mutationError),
        tone: "error",
      });
      return false;
    } finally {
      setAssigningGroupId(null);
    }
  }

  async function handleAssignMentor(
    groupId: number,
    mentorAssignments: GroupMentorDto[],
  ) {
    const mentorId = Number(selectedMentorIds[groupId]);

    if (!Number.isInteger(mentorId) || mentorId < 1) {
      setFeedback(groupId, {
        message: "Choose an active mentor before assigning the group.",
        tone: "error",
      });
      return false;
    }

    if (mentorAssignments.some((item) => item.accountId === mentorId)) {
      setFeedback(groupId, {
        message: "This mentor is already assigned to the group.",
        tone: "error",
      });
      return false;
    }

    setAssigningGroupId(groupId);
    setRowFeedback((current) => ({ ...current, [groupId]: undefined }));

    try {
      await assignMentorMutation.mutateAsync({
        groupId,
        payload: { mentorId },
      });
      setSelectedMentorIds((current) => ({ ...current, [groupId]: "" }));
      await groupsQuery.refetch();
      setFeedback(groupId, {
        message: "Mentor assignment saved.",
        tone: "success",
      });
      return true;
    } catch (mutationError) {
      setFeedback(groupId, {
        message: getMutationErrorMessage(mutationError),
        tone: "error",
      });
      return false;
    } finally {
      setAssigningGroupId(null);
    }
  }

  async function handleException(groupId: number, open: boolean) {
    setRowFeedback((current) => ({ ...current, [groupId]: undefined }));
    try {
      await exceptionMutation.mutateAsync({ groupId, open });
      setFeedback(groupId, {
        message: open
          ? "This group is open: its students can join, invite, leave and remove members."
          : "This group is locked again.",
        tone: "success",
      });
    } catch (mutationError) {
      setFeedback(groupId, {
        message: getMutationErrorMessage(mutationError),
        tone: "error",
      });
    }
  }

  async function handleConfirmUnassign() {
    if (!pendingUnassignment) return;

    const { groupId, role } = pendingUnassignment;
    setAssigningGroupId(groupId);
    setRowFeedback((current) => ({ ...current, [groupId]: undefined }));

    try {
      if (role === "instructor") {
        await unassignInstructorMutation.mutateAsync({ groupId });
      } else {
        await unassignMentorMutation.mutateAsync({
          groupId,
          mentorAccountId: pendingUnassignment.mentorAccountId,
        });
      }
      setPendingUnassignment(null);
      await groupsQuery.refetch();
      setFeedback(groupId, {
        message: `${role === "instructor" ? "Instructor" : "Mentor"} unassigned successfully.`,
        tone: "success",
      });
    } catch (mutationError) {
      setPendingUnassignment(null);
      setFeedback(groupId, {
        message: getMutationErrorMessage(mutationError),
        tone: "error",
      });
    } finally {
      setAssigningGroupId(null);
    }
  }

  async function handleConfirmDeleteGroup() {
    if (!pendingGroupDeletion) return;

    const { groupId } = pendingGroupDeletion;
    setRowFeedback((current) => ({ ...current, [groupId]: undefined }));
    try {
      await deleteGroupMutation.mutateAsync(groupId);
      setPendingGroupDeletion(null);
      if (viewingGroupId === groupId) setViewingGroupId(null);
      await groupsQuery.refetch();
    } catch (error) {
      setPendingGroupDeletion(null);
      setFeedback(groupId, {
        message: getMutationErrorMessage(error),
        tone: "error",
      });
    }
  }

  const isUnassigning =
    unassignInstructorMutation.isPending || unassignMentorMutation.isPending;

  return (
    <div className={pageClassName}>
      <PageHeader
        description="Review group status and manage Instructor or Mentor assignments safely."
        eyebrow="Admin"
        title="Assign instructors & mentors"
      />

      <MembershipLockCard />

      <Card>
        <CardContent className="grid gap-4">
          <form className={filterClassName} onSubmit={handleApplyFilters}>
            <TextInput
              icon={<Search size={16} />}
              label="Search groups"
              onChange={(event) => setGroupSearchInput(event.target.value)}
              placeholder="Group name, term, or course"
              value={groupSearchInput}
            />
            <div className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:grid-cols-1 max-[480px]:[&>button]:w-full">
              <Button type="submit">Apply filters</Button>
              <Button onClick={handleResetFilters} variant="secondary">
                Reset
              </Button>
            </div>
          </form>

          <div className="grid gap-2 border-t border-border pt-4">
            <span className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
              Group status
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter groups by status">
              {GROUP_STATUS_FILTERS.map((filter) => (
                <Button
                  aria-pressed={groupStatus === filter.value}
                  key={filter.value}
                  onClick={() => handleStatusChange(filter.value)}
                  size="sm"
                  variant={groupStatus === filter.value ? "primary" : "secondary"}
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background p-3 text-sm text-muted">
            <UserRoundPlus className="mt-0.5 shrink-0" size={18} />
            <span className="break-words">
              Only active groups with at least one member can receive a new
              assignment. Existing assignments can still be removed from
              inactive or empty groups.
            </span>
          </div>
        </CardContent>
      </Card>

      {groupsQuery.isLoading ? (
        <LoadingState title="Loading groups" />
      ) : groupsQuery.isError ? (
        <EmptyState
          description={getLoadErrorMessage(groupsQuery.error)}
          title="Assignment data unavailable"
        />
      ) : groups.length === 0 ? (
        <EmptyState
          description="No groups match the current group filter."
          title="No groups found"
        />
      ) : assigningGroupId !== null ? (
        <AssignmentResultsSkeleton rowCount={groups.length} />
      ) : (
        <div className="grid min-w-0 gap-5">
          <div className="grid min-w-0 grid-cols-2 gap-4 max-[980px]:grid-cols-1">
            {groups.map((group) => {
              const selectedInstructorId =
                selectedInstructorIds[group.id] ?? "";
              const selectedMentorId = selectedMentorIds[group.id] ?? "";
              const currentInstructorAccountId =
                group.instructorAccountId ?? group.instructorId;
              const mentorAssignments = getGroupMentors(group);
              const isSameInstructor =
                Boolean(selectedInstructorId) &&
                Number(selectedInstructorId) === currentInstructorAccountId;
              const isCurrentRowPending = assigningGroupId === group.id;
              const isCourseLocked = lockedCourses.has(
                `${group.term} ${group.courseCode}`.toUpperCase(),
              );
              const feedback = rowFeedback[group.id];
              const blockedReason =
                group.status !== "ACTIVE"
                  ? "This group is inactive. Remove an existing assignment if needed."
                  : group.memberCount === 0
                    ? "This group has no members and cannot receive a new assignment."
                    : undefined;

              return (
                <Card
                  className={cn(
                    "overflow-visible transition-opacity",
                    group.status === "INACTIVE" && "opacity-80",
                  )}
                  key={group.id}
                >
                  <CardContent className="grid gap-5">
                    <header className="grid min-w-0 gap-4 border-b border-border pb-5">
                      <div className="flex min-w-0 items-start justify-between gap-4 max-[520px]:flex-col">
                        <div className="grid min-w-0 gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <h2 className="m-0 min-w-0 break-words text-xl font-bold text-foreground">
                              {group.name}
                            </h2>
                            <Badge tone="neutral">Group {group.groupNo}</Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <BookOpen size={15} />
                              {group.term} · {group.courseCode}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users size={15} />
                              {group.memberCount}{" "}
                              {group.memberCount === 1 ? "member" : "members"}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap justify-end gap-2 max-[520px]:justify-start">
                          <Badge
                            tone={group.status === "ACTIVE" ? "success" : "danger"}
                          >
                            {group.status === "ACTIVE" ? "Active" : "Inactive"}
                          </Badge>
                          {group.memberCount === 0 && (
                            <Badge tone="warning">Empty group</Badge>
                          )}
                          {isCourseLocked && (
                            <Badge tone={group.isLock ? "neutral" : "brand"}>
                              {group.isLock ? "Locked" : "Lock exception"}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div
                        aria-label={`Actions for ${group.name}`}
                        className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-2.5 max-[620px]:grid-cols-1"
                        role="group"
                      >
                        <div className="grid min-w-0 grid-cols-[repeat(2,max-content)] gap-2 max-[620px]:grid-cols-2 max-[440px]:grid-cols-1">
                          <Button
                            className="max-[620px]:w-full"
                            icon={<Eye size={15} />}
                            onClick={() => setViewingGroupId(group.id)}
                            size="sm"
                            variant="secondary"
                          >
                            View members
                          </Button>
                          <Button
                            className="max-[620px]:w-full"
                            icon={<FileImage size={15} />}
                            onClick={() =>
                              router.push(`/admin/meeting-evidence?groupId=${group.id}`)
                            }
                            size="sm"
                            variant="secondary"
                          >
                            Meeting evidence
                          </Button>
                          {isCourseLocked && (
                            <Button
                              className="max-[620px]:w-full"
                              disabled={exceptionMutation.isPending}
                              icon={group.isLock ? <LockOpen size={15} /> : <Lock size={15} />}
                              onClick={() => void handleException(group.id, group.isLock)}
                              size="sm"
                              variant="secondary"
                            >
                              {group.isLock ? "Open this group" : "Lock again"}
                            </Button>
                          )}
                        </div>
                        <Button
                          className="max-[620px]:w-full"
                          icon={<Trash2 size={15} />}
                          onClick={() =>
                            setPendingGroupDeletion({
                              courseCode: group.courseCode,
                              groupId: group.id,
                              groupName: group.name,
                              groupNo: group.groupNo,
                              memberCount: group.memberCount,
                              term: group.term,
                            })
                          }
                          size="sm"
                          variant="danger"
                        >
                          Delete group
                        </Button>
                      </div>
                    </header>

                    {blockedReason && (
                      <div className="rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm leading-5 text-yellow-800">
                        {blockedReason} You can still remove an existing
                        assignment below.
                      </div>
                    )}

                    <div className="grid min-w-0 grid-cols-2 gap-3 max-[620px]:grid-cols-1">
                      <MentorAssignmentPanel
                        assignments={mentorAssignments}
                        blockedReason={blockedReason}
                        disabled={assigningGroupId !== null}
                        onAdd={() =>
                          handleAssignMentor(group.id, mentorAssignments)
                        }
                        onChange={(value) => {
                          setSelectedMentorIds((current) => ({
                            ...current,
                            [group.id]: value,
                          }));
                          setRowFeedback((current) => ({
                            ...current,
                            [group.id]: undefined,
                          }));
                        }}
                        onRemove={(assignment) =>
                          setPendingUnassignment({
                            groupId: group.id,
                            groupName: group.name,
                            mentorAccountId: assignment.accountId ?? undefined,
                            personName: assignment.mentor.fullName,
                            role: "mentor",
                          })
                        }
                        pending={isCurrentRowPending}
                        value={selectedMentorId}
                      />
                      <AssignmentPanel
                        blockedReason={blockedReason}
                        currentCode={group.instructorCode}
                        currentName={
                          group.instructorName ??
                          (currentInstructorAccountId
                            ? "Assigned instructor"
                            : null)
                        }
                        disabled={assigningGroupId !== null}
                        groupName={group.name}
                        isSameSelection={isSameInstructor}
                        onAssign={() =>
                          handleAssign(group.id, currentInstructorAccountId)
                        }
                        onChange={(value) => {
                          setSelectedInstructorIds((current) => ({
                            ...current,
                            [group.id]: value,
                          }));
                          setRowFeedback((current) => ({
                            ...current,
                            [group.id]: undefined,
                          }));
                        }}
                        onUnassign={
                          currentInstructorAccountId
                            ? () =>
                                setPendingUnassignment({
                                  groupId: group.id,
                                  groupName: group.name,
                                  personName:
                                    group.instructorName ??
                                    group.instructorCode ??
                                    "the current instructor",
                                  role: "instructor",
                                })
                            : undefined
                        }
                        pending={isCurrentRowPending}
                        role="INSTRUCTOR"
                        value={selectedInstructorId}
                      />
                    </div>

                    {feedback && (
                      <div
                        className={cn(
                          "rounded-xl border px-4 py-3 text-sm",
                          feedback.tone === "success"
                            ? "border-green-200 bg-green-50 text-green-800"
                            : "border-red-200 bg-red-50 text-red-700",
                        )}
                        role="status"
                      >
                        {feedback.message}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {groupTotalPages > 1 && (
            <Card>
              <CardContent className="flex min-w-0 flex-wrap items-center justify-between gap-4 max-[680px]:justify-center">
                <span className="text-sm text-muted max-[680px]:w-full max-[680px]:text-center">
                  Page {groupPage + 1} of {groupTotalPages} ({groupsPage?.totalElements ?? 0} groups)
                </span>
                <nav
                  aria-label="Assignment group pagination"
                  className="flex flex-wrap items-center justify-center gap-2"
                >
                  <Button
                    disabled={assigningGroupId !== null || groupPage === 0}
                    icon={<ChevronLeft size={16} />}
                    onClick={() =>
                      handleGroupPageChange(Math.max(0, groupPage - 1))
                    }
                    size="sm"
                    variant="secondary"
                  >
                    Previous
                  </Button>

                  {paginationItems.map((item) =>
                    typeof item === "number" ? (
                      <Button
                        aria-current={item === groupPage ? "page" : undefined}
                        aria-label={`Go to page ${item + 1}`}
                        className="min-w-9 px-3"
                        disabled={assigningGroupId !== null}
                        key={item}
                        onClick={() => handleGroupPageChange(item)}
                        size="sm"
                        variant={item === groupPage ? "primary" : "secondary"}
                      >
                        {item + 1}
                      </Button>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="px-1 text-sm font-semibold text-muted"
                        key={item}
                      >
                        …
                      </span>
                    ),
                  )}

                  <Button
                    disabled={
                      assigningGroupId !== null ||
                      groupPage >= groupTotalPages - 1
                    }
                    icon={<ChevronRight size={16} />}
                    onClick={() => handleGroupPageChange(groupPage + 1)}
                    size="sm"
                    variant="secondary"
                  >
                    Next
                  </Button>
                </nav>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {pendingUnassignment && (
        <ResponsiveDialog
          closeLabel="Cancel unassignment"
          closeOnBackdrop={!isUnassigning}
          closeOnEscape={!isUnassigning}
          description={`${pendingUnassignment.groupName} · ${pendingUnassignment.personName}`}
          footer={
            <>
              <Button
                disabled={isUnassigning}
                onClick={() => setPendingUnassignment(null)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={isUnassigning}
                icon={<UserRoundX size={16} />}
                onClick={handleConfirmUnassign}
                variant="danger"
              >
                {isUnassigning ? "Unassigning..." : "Confirm unassign"}
              </Button>
            </>
          }
          onClose={() => {
            if (!isUnassigning) setPendingUnassignment(null);
          }}
          title={`Unassign ${pendingUnassignment.role}`}
        >
          <p className="m-0 text-sm leading-6 text-muted">
            This removes the current assignment only. Existing meetings,
            milestone grades, and contribution history will be preserved.
          </p>
        </ResponsiveDialog>
      )}

      {pendingGroupDeletion && (
        <ResponsiveDialog
          closeLabel="Cancel group deletion"
          closeOnBackdrop={!deleteGroupMutation.isPending}
          closeOnEscape={!deleteGroupMutation.isPending}
          description={`${pendingGroupDeletion.term} · ${pendingGroupDeletion.courseCode} · Group ${pendingGroupDeletion.groupNo}`}
          footer={
            <>
              <Button
                disabled={deleteGroupMutation.isPending}
                onClick={() => setPendingGroupDeletion(null)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={deleteGroupMutation.isPending}
                icon={<Trash2 size={16} />}
                onClick={handleConfirmDeleteGroup}
                variant="danger"
              >
                {deleteGroupMutation.isPending ? "Deleting..." : "Delete permanently"}
              </Button>
            </>
          }
          onClose={() => {
            if (!deleteGroupMutation.isPending) setPendingGroupDeletion(null);
          }}
          title={`Delete ${pendingGroupDeletion.groupName}?`}
        >
          <p className="m-0 text-sm leading-6 text-muted">
            This permanently deletes the group and its {pendingGroupDeletion.memberCount}{" "}
            {pendingGroupDeletion.memberCount === 1 ? "member" : "members"}. Student accounts are kept. Groups with academic data cannot be deleted.
          </p>
        </ResponsiveDialog>
      )}

      {viewingGroupId !== null && (
        <GroupMembersDialog
          groupId={viewingGroupId}
          onClose={() => setViewingGroupId(null)}
          onGroupDeleted={() => {
            setViewingGroupId(null);
            void groupsQuery.refetch();
          }}
        />
      )}
    </div>
  );
}
