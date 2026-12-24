"use client";

import {
  AlertTriangle,
  CalendarClock,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useFeatureEnabled } from "@/modules/features";
import { useAvailableAcademicTerms } from "@/modules/feedback";
import {
  GroupAttendanceSummary,
  MeetingConfirmationStatus,
  getMeetingDisplayStatus,
  useGroupMeetings,
} from "@/modules/mentoring";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import {
  useClaimInstructorGroup,
  useInstructorGroupBoard,
} from "../../hooks";
import type {
  InstructorGroupAssignmentFilter,
  InstructorGroupBoardItemDto,
} from "../../types/instructor-groups.types";
import { MoveRequestInbox } from "../move-request-inbox";
import { ConfirmDialog } from "../student/confirm-dialog";
import { InstructorBoardFilters } from "./instructor-board-filters";
import {
  InstructorGroupDetailModal,
  InstructorGroupDetailPanel,
} from "./instructor-group-detail";
import { InstructorGroupRow } from "./instructor-group-row";

const DEFAULT_ASSIGNMENT: InstructorGroupAssignmentFilter = "AVAILABLE";

function optional(value: string) {
  const trimmed = value.trim();
  return trimmed || undefined;
}

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

/** Claiming such a group needs the instructor's confirmation. */
function registeredAnother(group: InstructorGroupBoardItemDto) {
  return group.registeredInstructorCode !== null && !group.registeredMe;
}

function describeCount(total: number, assignment: InstructorGroupAssignmentFilter) {
  const groups = total === 1 ? "group" : "groups";
  switch (assignment) {
    case "AVAILABLE":
      return `${total} available ${groups}`;
    case "MINE":
      return `You supervise ${total} ${groups}`;
    case "OTHER":
      return `${total} ${groups} with other instructors`;
    case "REGISTERED_ME":
      return `${total} ${groups} registered you`;
    default:
      return `${total} ${groups}`;
  }
}

function MeetingReportsDialog({
  groupId,
  groupName,
  onClose,
}: {
  groupId: number;
  groupName: string;
  onClose: () => void;
}) {
  const query = useGroupMeetings(groupId);
  const meetings = query.data?.data ?? [];
  const { enabled: attendanceOn } = useFeatureEnabled("MEETING_ATTENDANCE");

  return (
    <ResponsiveDialog
      description={groupName}
      onClose={onClose}
      title="Mentor meeting reports"
    >
      {query.isLoading ? (
        <LoadingState title="Loading meeting reports" />
      ) : query.isError ? (
        <EmptyState title="Unable to load reports" />
      ) : meetings.length === 0 ? (
        <EmptyState title="No meetings reported" />
      ) : (
        <div className="grid gap-3">
          {attendanceOn && (
            <section aria-label="Attendance by student" className="grid gap-2 rounded-xl border border-border bg-background p-4">
              <strong className="text-sm text-foreground">Attendance by student</strong>
              <GroupAttendanceSummary groupId={groupId} />
            </section>
          )}
          {meetings.map((meeting) => (
            <article
              className="grid gap-2 rounded-xl border border-border bg-background p-4"
              key={meeting.id}
            >
              <div className="flex flex-wrap justify-between gap-2">
                <strong>
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(meeting.startAt))}
                </strong>
                <Badge
                  tone={
                    meeting.status === "COMPLETED"
                      ? "success"
                      : meeting.status === "CANCELED"
                        ? "danger"
                        : "warning"
                  }
                >
                  {getMeetingDisplayStatus(meeting)}
                </Badge>
              </div>
              <span className="text-sm text-muted">
                {meeting.mentorName} · {meeting.note || "No note"}
              </span>
              <MeetingConfirmationStatus meeting={meeting} />
              {meeting.evidenceImageUrl ? (
                <a
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-primary"
                  href={meeting.evidenceImageUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <ExternalLink size={14} /> View evidence
                </a>
              ) : (
                <span className="text-xs text-muted">
                  No evidence submitted.
                </span>
              )}
            </article>
          ))}
        </div>
      )}
    </ResponsiveDialog>
  );
}

export function InstructorGroupsPage() {
  const [term, setTerm] = useState<string | null>(null);
  const [courseCode, setCourseCode] = useState("");
  const [assignment, setAssignment] =
    useState<InstructorGroupAssignmentFilter>(DEFAULT_ASSIGNMENT);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [isCompactLayout, setIsCompactLayout] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [claimGroup, setClaimGroup] =
    useState<InstructorGroupBoardItemDto | null>(null);
  const [meetingGroup, setMeetingGroup] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const termsQuery = useAvailableAcademicTerms();
  const availableTerms = useMemo(
    () => termsQuery.data?.data ?? [],
    [termsQuery.data?.data],
  );
  const selectedTerm = term ?? availableTerms[0]?.code ?? "";
  const canLoadBoard =
    !termsQuery.isLoading && !termsQuery.isError && selectedTerm.length > 0;
  const boardQuery = useInstructorGroupBoard(
    {
      assignment,
      courseCode: optional(courseCode),
      search: optional(debouncedSearch),
      term: optional(selectedTerm),
    },
    canLoadBoard,
  );
  const {
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
  } = boardQuery;
  const claimMutation = useClaimInstructorGroup();

  const firstPage = boardQuery.data?.pages[0]?.data;
  const summary = firstPage?.summary ?? null;
  const courses = useMemo(() => firstPage?.courses ?? [], [firstPage?.courses]);
  const total = firstPage?.groups.totalElements;
  const groups = useMemo(() => {
    const groupsById = new Map<number, InstructorGroupBoardItemDto>();
    boardQuery.data?.pages.forEach((page) => {
      page.data.groups.content.forEach((group) => groupsById.set(group.id, group));
    });
    return Array.from(groupsById.values());
  }, [boardQuery.data?.pages]);
  // Wide screens always show a group in the side panel; phones open one on tap.
  const selectedGroup =
    groups.find((group) => group.id === selectedGroupId) ??
    (isCompactLayout ? null : groups[0] ?? null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1080px)");
    const updateLayout = () => setIsCompactLayout(mediaQuery.matches);

    updateLayout();
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    // On narrow screens the list scrolls with the page, so watch the viewport.
    const root = isCompactLayout ? null : listRef.current;
    const sentinel = sentinelRef.current;
    if (
      (!isCompactLayout && !root) ||
      !sentinel ||
      !hasNextPage ||
      isFetchNextPageError
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: "240px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    fetchNextPage,
    groups.length,
    hasNextPage,
    isCompactLayout,
    isFetchNextPageError,
    isFetchingNextPage,
  ]);

  function resetSelection() {
    listRef.current?.scrollTo({ top: 0 });
    setSelectedGroupId(null);
  }

  function updateSearch(value: string) {
    resetSelection();
    setSearch(value);
  }

  function updateTerm(value: string) {
    resetSelection();
    setTerm(value);
    setCourseCode("");
  }

  function updateCourseCode(value: string) {
    resetSelection();
    setCourseCode(value);
  }

  function updateAssignment(value: InstructorGroupAssignmentFilter) {
    resetSelection();
    setAssignment(value);
  }

  function clearFilters() {
    resetSelection();
    setSearch("");
    setDebouncedSearch("");
    setCourseCode("");
    setAssignment(DEFAULT_ASSIGNMENT);
  }

  // The board may be refreshed while the dialog is open, and a registration can appear then.
  const claimTarget = claimGroup && (groups.find((group) => group.id === claimGroup.id) ?? claimGroup);

  /** Filters other than the search box, counted on the phone "Filters" button. */
  const extraFilterCount = [
    courseCode,
    assignment !== DEFAULT_ASSIGNMENT,
  ].filter(Boolean).length;
  const hasFilters = Boolean(search.trim()) || extraFilterCount > 0;

  async function handleClaim(group: InstructorGroupBoardItemDto) {
    try {
      await claimMutation.mutateAsync({
        confirmRegistration: registeredAnother(group),
        groupId: group.id,
      });
      toast.success(`You are now responsible for ${group.name}.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Claimed by someone else, registered another instructor meanwhile, or the quota was reached
        // or lowered: the server says which.
        await boardQuery.refetch();
        throw new ApiError(`${error.message}. The board has been refreshed.`, 409, error.payload);
      }
      throw error;
    }
  }

  /** The courses the instructor has a quota in, with how much of it is used. */
  const quotas = courses.filter((course) => course.maxGroups !== null && course.maxGroups !== undefined);
  const fullCourses = new Set(
    quotas.filter((course) => course.myGroups >= course.maxGroups!).map((course) => course.courseCode),
  );

  const groupActions = {
    isQuotaReached: (group: InstructorGroupBoardItemDto) => fullCourses.has(group.courseCode),
    isClaiming: claimMutation.isPending,
    onClaim: setClaimGroup,
    onViewMeetings: (group: InstructorGroupBoardItemDto) =>
      setMeetingGroup({ id: group.id, name: group.name }),
  };

  const filterFields = (layout: "bar" | "sheet") => (
    <InstructorBoardFilters
      assignment={assignment}
      courseCode={courseCode}
      courses={courses}
      layout={layout}
      onAssignmentChange={updateAssignment}
      onCourseCodeChange={updateCourseCode}
      onTermChange={updateTerm}
      summary={summary}
      term={selectedTerm}
      terms={availableTerms}
      termsLoading={termsQuery.isLoading}
    />
  );

  let listContent;
  if (termsQuery.isLoading || (canLoadBoard && boardQuery.isPending)) {
    listContent = <LoadingState className="min-h-48" title="Loading group board" />;
  } else if (termsQuery.isError) {
    listContent = (
      <EmptyState
        className="m-3 min-h-48 border-red-200 bg-red-50"
        description={getErrorMessage(termsQuery.error)}
        icon={<AlertTriangle size={22} />}
        title="Unable to load group board"
      />
    );
  } else if (availableTerms.length === 0) {
    listContent = (
      <EmptyState
        className="m-3 min-h-48"
        description="The group board becomes available when an academic term is open."
        icon={<CalendarClock size={22} />}
        title="No open academic terms"
      />
    );
  } else if (boardQuery.isError && groups.length === 0) {
    listContent = (
      <EmptyState
        className="m-3 min-h-48 border-red-200 bg-red-50"
        description={getErrorMessage(boardQuery.error)}
        icon={<AlertTriangle size={22} />}
        title="Unable to load group board"
      />
    );
  } else if (groups.length === 0) {
    listContent = (
      <EmptyState
        className="m-3 min-h-48"
        description={
          assignment === "AVAILABLE"
            ? "No available group matches. Pick “All groups”, change the filters, or clear the search."
            : "Try changing or clearing the filters."
        }
        icon={<Users size={22} />}
        title="No groups found"
      />
    );
  } else {
    listContent = (
      <>
        <div className="divide-y divide-border">
          {groups.map((group) => (
            <InstructorGroupRow
              active={selectedGroup?.id === group.id}
              group={group}
              key={group.id}
              onClick={setSelectedGroupId}
            />
          ))}
        </div>
        <div aria-hidden="true" className="h-px w-full" ref={sentinelRef} />
        {isFetchingNextPage && (
          <div
            aria-live="polite"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 text-sm text-muted"
          >
            <LoaderCircle className="animate-spin" size={17} />
            Loading more groups...
          </div>
        )}
        {isFetchNextPageError && (
          <div className="m-3 grid justify-items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-center">
            <p className="m-0 text-sm text-red-700">
              {getErrorMessage(boardQuery.error)}
            </p>
            <Button onClick={() => void fetchNextPage()} size="sm" variant="secondary">
              Retry
            </Button>
          </div>
        )}
        {!hasNextPage && !isFetchNextPageError && (
          <p className="m-0 border-t border-border py-3 text-center text-xs text-muted">
            You have reached the end of the list.
          </p>
        )}
      </>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex items-center justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h1 className="m-0 text-2xl leading-tight font-bold text-foreground min-[761px]:text-[28px]">
            Group board
          </h1>
          <p className="m-0 text-sm text-muted max-[640px]:hidden">
            Browse groups in open terms and claim one to supervise.
          </p>
        </div>
        <Button
          className="shrink-0"
          disabled={boardQuery.isFetching}
          icon={
            <RefreshCw
              className={cn(boardQuery.isFetching && "animate-spin")}
              size={16}
            />
          }
          onClick={() => void boardQuery.refetch()}
          variant="secondary"
        >
          Refresh
        </Button>
      </header>

      <MoveRequestInbox />

      {quotas.length > 0 && (
        <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-muted">
          Your group quota:
          {quotas.map((course) => (
            <Badge key={course.courseCode} size="sm" tone={fullCourses.has(course.courseCode) ? "warning" : "neutral"}>
              {course.courseCode} {course.myGroups}/{course.maxGroups}
            </Badge>
          ))}
        </p>
      )}

      <Card className="flex flex-wrap items-center gap-3 p-3">
        <TextInput
          aria-label="Search groups or students"
          fieldClassName="min-w-[200px] flex-1"
          icon={<Search size={16} />}
          onChange={(event) => updateSearch(event.target.value)}
          placeholder="Group, project, student ID, email, class..."
          shellClassName="h-10!"
          value={search}
        />
        {isCompactLayout ? (
          <Button
            icon={<SlidersHorizontal size={16} />}
            onClick={() => setIsFilterSheetOpen(true)}
            variant="secondary"
          >
            {extraFilterCount > 0 ? `Filters (${extraFilterCount})` : "Filters"}
          </Button>
        ) : (
          filterFields("bar")
        )}
      </Card>

      <Card
        className={cn(
          "overflow-hidden p-0",
          !isCompactLayout &&
            "sticky top-6 grid h-[calc(100dvh-3rem)] min-h-[520px] grid-cols-[minmax(340px,420px)_minmax(0,1fr)]",
        )}
      >
        <div
          className={cn(
            "grid min-h-0 grid-rows-[auto_minmax(0,1fr)]",
            !isCompactLayout && "border-r border-border",
          )}
        >
          <div className="flex min-h-10 items-center justify-between gap-2 border-b border-border px-3.5 py-1.5 text-xs text-muted">
            <span aria-live="polite">
              {typeof total === "number" && describeCount(total, assignment)}
            </span>
            {hasFilters && (
              <button
                className="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold text-brand-primary"
                onClick={clearFilters}
                type="button"
              >
                <RotateCcw size={13} />
                <span className="text-xs">Clear filters</span>
              </button>
            )}
          </div>

          <div
            className={cn(
              !isCompactLayout && "min-h-0 overflow-y-auto [scrollbar-gutter:stable]",
            )}
            ref={listRef}
          >
            {listContent}
          </div>
        </div>

        {!isCompactLayout && (
          <div className="min-h-0 overflow-hidden">
            <InstructorGroupDetailPanel group={selectedGroup} {...groupActions} />
          </div>
        )}
      </Card>

      {isFilterSheetOpen && (
        <ResponsiveDialog
          closeLabel="Close filters"
          footer={
            <>
              <Button
                disabled={!hasFilters}
                onClick={clearFilters}
                variant="secondary"
              >
                Clear all
              </Button>
              <Button onClick={() => setIsFilterSheetOpen(false)}>
                Show results
              </Button>
            </>
          }
          onClose={() => setIsFilterSheetOpen(false)}
          title="Filters"
        >
          {filterFields("sheet")}
        </ResponsiveDialog>
      )}

      {isCompactLayout && selectedGroup && (
        <InstructorGroupDetailModal
          group={selectedGroup}
          key={selectedGroup.id}
          onClose={() => setSelectedGroupId(null)}
          {...groupActions}
        />
      )}

      {claimTarget && (
        <ConfirmDialog
          confirmLabel="Claim group"
          description={`You will become the instructor responsible for ${claimTarget.name}. Only the head of subject or an admin can change this assignment later.`}
          onClose={() => setClaimGroup(null)}
          onConfirm={() => handleClaim(claimTarget)}
          title="Claim this group?"
        >
          <div className="rounded-xl border border-border bg-background p-4 text-sm">
            <strong className="block text-foreground">{claimTarget.name}</strong>
            <span className="text-muted">
              {claimTarget.term} · {claimTarget.courseCode} · Group {claimTarget.groupNo}
            </span>
          </div>
          {registeredAnother(claimTarget) && (
            <p className="m-0 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
              This group registered {claimTarget.registeredInstructorName} ({claimTarget.registeredInstructorCode})
              for its checkpoints. Claim it only if you still want to supervise it; the group will be told.
            </p>
          )}
        </ConfirmDialog>
      )}

      {meetingGroup && (
        <MeetingReportsDialog
          groupId={meetingGroup.id}
          groupName={meetingGroup.name}
          onClose={() => setMeetingGroup(null)}
        />
      )}
    </div>
  );
}
