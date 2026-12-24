"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Inbox,
  LayoutDashboard,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth";
import {
  ActionConfirmDialog,
  Button,
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import {
  useAcceptInvitation,
  useCancelJoinRequest,
  useCreateGroup,
  useCreateJoinRequest,
  useDeclineInvitation,
  useDiscoverGroups,
  useGroup,
  useMyGroups,
  useMyInvitations,
  useMyJoinRequests,
  useMyMoveRequests,
  useRecruitmentRoles,
} from "../../hooks";
import { resolveActiveGroup, useActiveGroupStore } from "../../stores";
import { DISCOVER_COURSE_CODES } from "../../types";
import type {
  DiscoverCourseCode,
  GroupJoinRequestDto,
  GroupRecruitmentNeedDto,
  GroupSummaryDto,
  InvitationDto,
} from "../../types";
import { ActiveGroupWorkspace } from "./active-group-workspace";
import { DiscoverFilterFields } from "./discover-filters";
import { DiscoverGroupCard } from "./discover-group-card";
import { DiscoverGroupDetail } from "./discover-group-detail";
import { GroupDetailModal } from "./group-detail-modal";
import { GroupFormModal } from "./group-form-modal";
import { InvitationList } from "./invitation-list";
import { MyJoinRequestsSection } from "./join-request-section";
import { MyMoveRequests } from "./my-move-requests";

type ConfirmAction = {
  confirmLabel: string;
  description: string;
  onConfirm: () => Promise<unknown>;
  title: string;
  tone?: "default" | "danger";
};

type GroupsSection = "workspace" | "discover" | "invitations";

function getErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

function buildPendingRequestMap(requests: GroupJoinRequestDto[]) {
  return new Map(
    requests
      .filter((request) => request.status === "PENDING")
      .map((request) => [request.groupId, request]),
  );
}

type StudentGroupsPageProps = {
  initialGroupId?: number | null;
  initialSection?: GroupsSection;
};

export function StudentGroupsPage({
  initialGroupId,
  initialSection = "workspace",
}: StudentGroupsPageProps) {
  const sessionEmail = useAuthStore((state) => state.session?.user.email);
  const [activeSection, setActiveSection] =
    useState<GroupsSection>(initialSection);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [studentGpa, setStudentGpa] = useState("");
  const [neededRole, setNeededRole] = useState<
    "" | GroupRecruitmentNeedDto["role"]
  >("");
  const [courseCode, setCourseCode] = useState<"" | DiscoverCourseCode>("");
  const [showFullGroups, setShowFullGroups] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [isCompactDiscoverLayout, setIsCompactDiscoverLayout] =
    useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const discoverListRef = useRef<HTMLDivElement>(null);
  const discoverSentinelRef = useRef<HTMLDivElement>(null);
  const storedActiveGroupId = useActiveGroupStore(
    (state) => state.activeGroupId,
  );
  const setActiveGroupId = useActiveGroupStore(
    (state) => state.setActiveGroupId,
  );

  const myGroupsQuery = useMyGroups();
  const myInvitationsQuery = useMyInvitations();
  const recruitmentRolesQuery = useRecruitmentRoles();
  const discoverGroupsQuery = useDiscoverGroups(
    {
      availableOnly: showFullGroups ? undefined : true,
      courseCode: courseCode || undefined,
      name: debouncedSearch || undefined,
      neededRole: neededRole || undefined,
      studentGpa: studentGpa ? Number(studentGpa) : undefined,
    },
    activeSection === "discover",
  );
  const {
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
  } = discoverGroupsQuery;
  const myJoinRequestsQuery = useMyJoinRequests();
  // Nobody can create a group once every course is locked.
  const canCreateGroup =
    (useMyMoveRequests().data?.data.lockedCourses.length ?? 0) <
    DISCOVER_COURSE_CODES.length;
  const createGroupMutation = useCreateGroup();
  const createJoinRequestMutation = useCreateJoinRequest();
  const cancelJoinRequestMutation = useCancelJoinRequest();
  const acceptInvitationMutation = useAcceptInvitation();
  const declineInvitationMutation = useDeclineInvitation();

  const myGroups = useMemo(
    () => myGroupsQuery.data?.data ?? [],
    [myGroupsQuery.data?.data],
  );
  const activeGroupSummary = resolveActiveGroup(
    myGroups,
    initialGroupId ?? storedActiveGroupId ?? null,
  );
  const effectiveGroupId = activeGroupSummary?.id ?? null;
  const activeGroupQuery = useGroup(effectiveGroupId);
  const activeGroup = activeGroupQuery.data?.data ?? null;
  const invitations = myInvitationsQuery.data?.data ?? [];
  const joinRequests = useMemo(
    () => myJoinRequestsQuery.data?.data ?? [],
    [myJoinRequestsQuery.data?.data],
  );
  const pendingRequests = useMemo(
    () => buildPendingRequestMap(joinRequests),
    [joinRequests],
  );
  const recruitmentRoles = recruitmentRolesQuery.data?.data ?? [];
  const pendingInvitationCount = invitations.filter(
    (invitation) => invitation.status === "PENDING",
  ).length;
  const pendingRequestCount = joinRequests.filter(
    (request) => request.status === "PENDING",
  ).length;

  useEffect(() => {
    if (
      initialGroupId &&
      activeGroupSummary?.id === initialGroupId &&
      storedActiveGroupId !== initialGroupId
    ) {
      setActiveGroupId(activeGroupSummary.id);
    }
  }, [
    activeGroupSummary,
    initialGroupId,
    setActiveGroupId,
    storedActiveGroupId,
  ]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1080px)");
    const updateLayout = () => setIsCompactDiscoverLayout(mediaQuery.matches);

    updateLayout();
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const recruitingGroups = useMemo(() => {
    const groupsById = new Map<number, GroupSummaryDto>();
    discoverGroupsQuery.data?.pages.forEach((page) => {
      page.data.content.forEach((group) => groupsById.set(group.id, group));
    });
    return Array.from(groupsById.values());
  }, [discoverGroupsQuery.data?.pages]);
  const discoverTotal = discoverGroupsQuery.data?.pages[0]?.data.totalElements;

  useEffect(() => {
    if (activeSection !== "discover") return;

    // On narrow screens the list scrolls with the page, so watch the viewport.
    const root = isCompactDiscoverLayout ? null : discoverListRef.current;
    const sentinel = discoverSentinelRef.current;
    if (
      (!isCompactDiscoverLayout && !root) ||
      !sentinel ||
      !hasNextPage ||
      isFetchNextPageError
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry?.isIntersecting &&
          hasNextPage &&
          !isFetchNextPageError &&
          !isFetchingNextPage
        ) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: "240px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    activeSection,
    fetchNextPage,
    hasNextPage,
    isCompactDiscoverLayout,
    isFetchNextPageError,
    isFetchingNextPage,
    recruitingGroups.length,
  ]);

  function resetDiscoverSelection() {
    discoverListRef.current?.scrollTo({ top: 0 });
    setSelectedGroupId(null);
  }
  function updateDiscoverSearch(value: string) {
    resetDiscoverSelection();
    setSearch(value);
  }

  function updateStudentGpa(value: string) {
    resetDiscoverSelection();
    if (!value) {
      setStudentGpa("");
      return;
    }

    const parsedValue = Number(value);
    if (Number.isNaN(parsedValue)) return;
    if (parsedValue < 0) {
      setStudentGpa("0");
      return;
    }
    if (parsedValue > 4) {
      setStudentGpa("4");
      return;
    }
    setStudentGpa(value);
  }

  function updateNeededRole(value: "" | GroupRecruitmentNeedDto["role"]) {
    resetDiscoverSelection();
    setNeededRole(value);
  }

  function updateCourseCode(value: "" | DiscoverCourseCode) {
    resetDiscoverSelection();
    setCourseCode(value);
  }

  function updateShowFullGroups(value: boolean) {
    resetDiscoverSelection();
    setShowFullGroups(value);
  }

  function clearDiscoverFilters() {
    resetDiscoverSelection();
    setSearch("");
    setDebouncedSearch("");
    setStudentGpa("");
    setNeededRole("");
    setCourseCode("");
    setShowFullGroups(false);
  }

  /** Filters other than the search box, counted on the phone "Filters" button. */
  const extraFilterCount = [
    courseCode,
    neededRole,
    studentGpa,
    showFullGroups,
  ].filter(Boolean).length;
  const hasDiscoverFilters = Boolean(search.trim()) || extraFilterCount > 0;


  function confirmAcceptInvitation(invitation: InvitationDto) {
    setConfirmAction({
      confirmLabel: "Accept invitation",
      description: `Join ${invitation.groupName}?`,
      onConfirm: () => acceptInvitationMutation.mutateAsync(invitation.id),
      title: "Accept invitation",
    });
  }

  function confirmDeclineInvitation(invitation: InvitationDto) {
    setConfirmAction({
      confirmLabel: "Decline invitation",
      description: `Decline invitation from ${invitation.groupName}?`,
      onConfirm: () => declineInvitationMutation.mutateAsync(invitation.id),
      title: "Decline invitation",
      tone: "danger",
    });
  }

  function confirmCancelJoinRequest(request: GroupJoinRequestDto) {
    setConfirmAction({
      confirmLabel: "Cancel request",
      description: `Cancel your pending request to join ${request.groupName}?`,
      onConfirm: () =>
        cancelJoinRequestMutation.mutateAsync({
          groupId: request.groupId,
          requestId: request.id,
        }),
      title: "Cancel join request?",
      tone: "danger",
    });

    return Promise.resolve();
  }

  async function requestJoin(group: GroupSummaryDto, message?: string) {
    await createJoinRequestMutation.mutateAsync({
      groupId: group.id,
      payload: { message },
    });
  }

  if (myGroupsQuery.isLoading) {
    return (
      <LoadingState
        description="Checking your current group membership."
        title="Loading groups"
      />
    );
  }

  if (myGroupsQuery.error) {
    return (
      <EmptyState
        className="border-red-200 bg-red-50"
        description={getErrorMessage(myGroupsQuery.error)}
        icon={<AlertTriangle size={22} />}
        title="Unable to load groups"
      />
    );
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div
        aria-label="Group sections"
        className="flex w-fit max-w-full snap-x snap-mandatory items-center gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-border bg-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-[480px]:w-full"
        role="tablist"
      >
        {(
          [
            {
              count: myGroups.length,
              icon: <LayoutDashboard size={16} />,
              id: "workspace",
              label: "My Groups",
            },
            {
              count: 0,
              icon: <Search size={16} />,
              id: "discover",
              label: "Discover Groups",
              shortLabel: "Discover",
            },
            {
              count: pendingInvitationCount + pendingRequestCount,
              icon: <Inbox size={16} />,
              id: "invitations",
              label: "Invitations",
            },
          ] as const
        ).map((section) => (
          <button
            aria-selected={activeSection === section.id}
            className={cn(
              "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-lg px-3 text-sm font-bold text-muted transition-[background,color,box-shadow]",
              activeSection === section.id
                ? "bg-background text-foreground shadow-sm"
                : "hover:bg-background/70 hover:text-foreground",
            )}
            key={section.id}
            onClick={() => {
              setActiveSection(section.id);
              setSelectedGroupId(null);
            }}
            role="tab"
            type="button"
          >
            <span className="inline-flex max-[480px]:hidden">{section.icon}</span>
            {"shortLabel" in section ? (
              <>
                <span className="max-[480px]:sr-only">{section.label}</span>
                <span aria-hidden="true" className="min-[481px]:hidden">
                  {section.shortLabel}
                </span>
              </>
            ) : (
              section.label
            )}
            {typeof section.count === "number" && section.count > 0 && (
              <Badge tone={section.id === "invitations" ? "warning" : "neutral"}>
                {section.count}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {activeSection === "workspace" &&
        (myGroups.length === 0 ? (
          <div className="grid gap-6">
            <PageHeader
              actions={
                canCreateGroup ? (
                  <Button
                    icon={<Plus size={16} />}
                    onClick={() => setIsCreateOpen(true)}
                  >
                    Create group
                  </Button>
                ) : undefined
              }
              description={
                canCreateGroup
                  ? "Create a group or discover an active group to join."
                  : "The department locked the groups. Send a request to join one."
              }
              eyebrow="Student"
              title="My Group Workspace"
            />
            <EmptyState
              description={
                canCreateGroup
                  ? "Create your own group or browse recruiting groups to send a join request."
                  : "Ask to join a group below."
              }
              icon={<Users size={22} />}
              title="You do not have a group yet"
            />
            <MyMoveRequests />
          </div>
        ) : activeGroupQuery.isLoading ? (
          <LoadingState title="Loading group workspace" />
        ) : !activeGroup ? (
          <EmptyState
            className="border-red-200 bg-red-50"
            description="Your group summary loaded, but the detail endpoint did not return a group."
            icon={<AlertTriangle size={22} />}
            title="Group detail unavailable"
          />
        ) : (
          <ActiveGroupWorkspace
            group={activeGroup}
            key={activeGroup.id}
            sessionEmail={sessionEmail}
          />
        ))}

      {activeSection === "discover" && (
        <div className="grid gap-4">
          <header className="flex items-center justify-between gap-3">
            <div className="grid min-w-0 gap-1">
              <h1 className="m-0 text-2xl leading-tight font-bold text-foreground min-[761px]:text-[28px]">
                Discover Groups
              </h1>
              <p className="m-0 text-sm text-muted max-[640px]:hidden">
                Find a group with open spots and ask to join, or start your own.
              </p>
            </div>
            {canCreateGroup && (
              <Button
                className="shrink-0"
                icon={<Plus size={16} />}
                onClick={() => setIsCreateOpen(true)}
              >
                Create group
              </Button>
            )}
          </header>

          <Card className="grid gap-2 p-3">
            <div className="flex flex-wrap items-center gap-3">
              <TextInput
                aria-label="Search groups"
                fieldClassName="min-w-[200px] flex-1"
                icon={<Search size={16} />}
                onChange={(event) => updateDiscoverSearch(event.target.value)}
                placeholder="Search group, project, leader or group no."
                shellClassName="h-10!"
                value={search}
              />
              {isCompactDiscoverLayout ? (
                <Button
                  icon={<SlidersHorizontal size={16} />}
                  onClick={() => setIsFilterSheetOpen(true)}
                  variant="secondary"
                >
                  {extraFilterCount > 0 ? `Filters (${extraFilterCount})` : "Filters"}
                </Button>
              ) : (
                <DiscoverFilterFields
                  courseCode={courseCode}
                  layout="bar"
                  neededRole={neededRole}
                  onCourseCodeChange={updateCourseCode}
                  onNeededRoleChange={updateNeededRole}
                  onShowFullGroupsChange={updateShowFullGroups}
                  onStudentGpaChange={updateStudentGpa}
                  roles={recruitmentRoles}
                  rolesLoading={recruitmentRolesQuery.isLoading}
                  showFullGroups={showFullGroups}
                  studentGpa={studentGpa}
                />
              )}
            </div>
            {recruitmentRolesQuery.isError && (
              <p className="m-0 text-xs text-red-600">
                Recruiting positions could not be loaded. Try refreshing the
                page.
              </p>
            )}
          </Card>

          <Card
            className={cn(
              "overflow-hidden p-0",
              !isCompactDiscoverLayout &&
                "sticky top-6 grid h-[calc(100dvh-3rem)] min-h-[520px] grid-cols-[minmax(340px,400px)_minmax(0,1fr)]",
            )}
          >
            <div
              className={cn(
                "grid min-h-0 grid-rows-[auto_minmax(0,1fr)]",
                !isCompactDiscoverLayout && "border-r border-border",
              )}
            >
              <div className="flex min-h-10 items-center justify-between gap-2 border-b border-border px-3.5 py-1.5 text-xs text-muted">
                <span aria-live="polite">
                  {typeof discoverTotal === "number" &&
                    `${discoverTotal} ${discoverTotal === 1 ? "group" : "groups"}${
                      showFullGroups ? "" : " with open spots"
                    }`}
                </span>
                {hasDiscoverFilters && (
                  <button
                    className="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold text-brand-primary"
                    onClick={clearDiscoverFilters}
                    type="button"
                  >
                    <RotateCcw size={13} />
                    <span className="text-xs">Clear filters</span>
                  </button>
                )}
              </div>

              <div
                className={cn(
                  !isCompactDiscoverLayout &&
                    "min-h-0 overflow-y-auto [scrollbar-gutter:stable]",
                )}
                ref={discoverListRef}
              >
                {discoverGroupsQuery.isPending ? (
                  <LoadingState className="min-h-48" title="Loading groups" />
                ) : discoverGroupsQuery.isError &&
                  recruitingGroups.length === 0 ? (
                  <EmptyState
                    className="m-3 min-h-48 border-red-200 bg-red-50"
                    description={getErrorMessage(discoverGroupsQuery.error)}
                    icon={<AlertTriangle size={22} />}
                    title="Unable to load groups"
                  />
                ) : recruitingGroups.length === 0 ? (
                  <EmptyState
                    className="m-3 min-h-48"
                    description={
                      showFullGroups
                        ? "Try changing or clearing the filters, or create your own group."
                        : "No group with open spots matches. Turn on “Show full groups”, change the filters, or create your own group."
                    }
                    icon={<Users size={22} />}
                    title="No groups found"
                  />
                ) : (
                  <>
                    <div className="divide-y divide-border">
                      {recruitingGroups.map((group) => (
                        <DiscoverGroupCard
                          active={selectedGroupId === group.id}
                          group={group}
                          key={group.id}
                          onClick={setSelectedGroupId}
                          requested={pendingRequests.has(group.id)}
                        />
                      ))}
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-px w-full"
                      ref={discoverSentinelRef}
                    />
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
                          {getErrorMessage(discoverGroupsQuery.error)}
                        </p>
                        <Button
                          onClick={() => void fetchNextPage()}
                          size="sm"
                          variant="secondary"
                        >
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
                )}
              </div>
            </div>

            {!isCompactDiscoverLayout && (
              <div className="min-h-0 overflow-hidden">
                <DiscoverGroupDetail
                  groupId={selectedGroupId}
                  onCancelRequest={confirmCancelJoinRequest}
                  onRequestJoin={requestJoin}
                  pendingRequest={
                    selectedGroupId
                      ? pendingRequests.get(selectedGroupId) ?? null
                      : null
                  }
                />
              </div>
            )}
          </Card>

          {isFilterSheetOpen && (
            <ResponsiveDialog
              closeLabel="Close filters"
              footer={
                <>
                  <Button
                    disabled={!hasDiscoverFilters}
                    onClick={clearDiscoverFilters}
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
              <DiscoverFilterFields
                courseCode={courseCode}
                layout="sheet"
                neededRole={neededRole}
                onCourseCodeChange={updateCourseCode}
                onNeededRoleChange={updateNeededRole}
                onShowFullGroupsChange={updateShowFullGroups}
                onStudentGpaChange={updateStudentGpa}
                roles={recruitmentRoles}
                rolesLoading={recruitmentRolesQuery.isLoading}
                showFullGroups={showFullGroups}
                studentGpa={studentGpa}
              />
            </ResponsiveDialog>
          )}
        </div>
      )}

      {activeSection === "invitations" && (
        <div className="grid gap-6">
          <PageHeader
            description="Review invitations and track requests you have sent to other groups."
            eyebrow="Student"
            title="Invitations & Requests"
          />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)] gap-6 max-[1080px]:grid-cols-1">
            <InvitationList
              emptyDescription="Invitations from group leaders will appear here."
              invitations={invitations}
              mode="received"
              onAccept={confirmAcceptInvitation}
              onDecline={confirmDeclineInvitation}
              title="Invitations"
            />
            <MyJoinRequestsSection />
          </div>
        </div>
      )}

      {isCreateOpen && (
        <GroupFormModal
          mode="create"
          onClose={() => setIsCreateOpen(false)}
          onSubmit={async (payload) => {
            const response = await createGroupMutation.mutateAsync(payload);
            setActiveGroupId(response.data.id);
            setActiveSection("workspace");
          }}
        />
      )}

      {selectedGroupId && activeSection !== "discover" && (
        <GroupDetailModal
          groupId={selectedGroupId}
          onCancelRequest={confirmCancelJoinRequest}
          onClose={() => setSelectedGroupId(null)}
          onRequestJoin={requestJoin}
          pendingRequest={pendingRequests.get(selectedGroupId) ?? null}
        />
      )}

      {selectedGroupId &&
        activeSection === "discover" &&
        isCompactDiscoverLayout && (
          <GroupDetailModal
            groupId={selectedGroupId}
            onCancelRequest={confirmCancelJoinRequest}
            onClose={() => setSelectedGroupId(null)}
            onRequestJoin={requestJoin}
            pendingRequest={pendingRequests.get(selectedGroupId) ?? null}
          />
        )}

      {confirmAction && (
        <ActionConfirmDialog
          confirmLabel={confirmAction.confirmLabel}
          description={confirmAction.description}
          onClose={() => setConfirmAction(null)}
          onConfirm={confirmAction.onConfirm}
          title={confirmAction.title}
          tone={confirmAction.tone}
        />
      )}
    </div>
  );
}
