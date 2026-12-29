"use client";

import { LoaderCircle, Search, SlidersHorizontal, UserPlus, Users, X } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { useAvailableAcademicTerms } from "@/modules/feedback";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  Select,
  TextInput,
} from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import { useGroupQuotas, useHeadGroups, useHeadedCourses, useUngroupedCourseStudents } from "../hooks";
import type { CourseHeadScope, HeadGroupDto, HeadGroupFilter, InstructorGroupLoad } from "../types";
import { GroupQuotaCard } from "./group-quota-card";
import { HeadGroupDialog } from "./head-group-dialog";
import { RegistrationWindowCard } from "./registration-window-card";
import { UngroupedStudentsCard } from "./ungrouped-students-card";

type AssignmentTab = "groups" | "settings" | "ungrouped";

const TABS_ID = "head-assignment-tabs";
const panelId = (tab: AssignmentTab) => `head-assignment-${tab}`;
const headCellClassName = "py-2 pr-3 font-medium";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}

/** The members' FAP lecturers with how many members each teaches, most first. */
function countLecturers(group: HeadGroupDto) {
  const counts = new Map<string, number>();
  for (const member of group.members) {
    const code = member.fapLecturerCode ?? "Unknown";
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([code, count]) => ({ code, count }));
}

/** The head of subject limits the groups per instructor and assigns the groups of an open term. */
export function GroupAssignmentPage() {
  const coursesQuery = useHeadedCourses();
  const termsQuery = useAvailableAcademicTerms();
  const courses = coursesQuery.data?.data ?? [];
  const terms = (termsQuery.data?.data ?? []).map((item) => item.code);
  const [courseChoice, setCourseChoice] = useState<string | null>(null);
  const [termChoice, setTermChoice] = useState<string | null>(null);
  const [tab, setTab] = useState<AssignmentTab>("groups");
  const courseCode = courseChoice && courses.includes(courseChoice) ? courseChoice : courses[0] ?? "";
  const term = termChoice && terms.includes(termChoice) ? termChoice : terms[0] ?? "";

  if (coursesQuery.isLoading || termsQuery.isLoading) {
    return <LoadingState title="Loading your courses" />;
  }
  if (courses.length === 0) {
    return (
      <EmptyState
        description="Only the head of subject of a course can see this page. Ask the administrator if you should be one."
        title="You are not the head of a subject"
      />
    );
  }

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        actions={
          <>
            {courses.length > 1 && (
              <Select
                fieldClassName="w-36"
                id="assignment-course"
                label="Course"
                onChange={(event) => setCourseChoice(event.target.value)}
                value={courseCode}
              >
                {courses.map((course) => <option key={course} value={course}>{course}</option>)}
              </Select>
            )}
            {terms.length > 1 && (
              <Select
                fieldClassName="w-36"
                id="assignment-term"
                label="Term"
                onChange={(event) => setTermChoice(event.target.value)}
                value={term}
              >
                {terms.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            )}
          </>
        }
        description="Assign the groups of your course to instructors, find a group for students without one, and limit how many groups each instructor takes."
        eyebrow={`Head of subject · ${courseCode}${term ? ` · ${term}` : ""}`}
        title="Group assignment"
      />
      {term ? (
        <GroupAssignmentWorkspace
          key={`${term}-${courseCode}`}
          onTabChange={setTab}
          scope={{ courseCode, term }}
          tab={tab}
        />
      ) : (
        <EmptyState
          description="Groups can be assigned while an academic term is open."
          title="No open academic term"
        />
      )}
    </div>
  );
}

function GroupAssignmentWorkspace({ onTabChange, scope, tab }: {
  onTabChange: (tab: AssignmentTab) => void;
  scope: CourseHeadScope;
  tab: AssignmentTab;
}) {
  const [filter, setFilter] = useState<HeadGroupFilter>("ALL");
  // One instructor from the quota table: the groups they supervise, or those that registered them.
  const [instructor, setInstructor] = useState<{ load: InstructorGroupLoad; registered: boolean } | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [openGroup, setOpenGroup] = useState<HeadGroupDto | null>(null);
  const quotasQuery = useGroupQuotas(scope);
  const groupsQuery = useHeadGroups({
    ...scope,
    filter,
    instructorId: instructor && !instructor.registered ? instructor.load.instructorId : undefined,
    registeredInstructorId: instructor?.registered ? instructor.load.instructorId : undefined,
    search: debouncedSearch || undefined,
  });
  const { fetchNextPage, hasNextPage, isFetchNextPageError, isFetchingNextPage, isPlaceholderData } = groupsQuery;
  const quotas = quotasQuery.data?.data;
  // The list its tab starts with, so the count costs no extra request.
  const ungroupedCount = useUngroupedCourseStudents({ ...scope, includeWithoutClass: false })
    .data?.pages.at(-1)?.data.totalElements ?? 0;
  const pages = groupsQuery.data?.pages;
  const total = pages?.at(-1)?.data.totalElements ?? 0;
  // A group can move to a later page while the list loads; show it once.
  const groups = useMemo(
    () => [...new Map(pages?.flatMap((page) => page.data.content).map((group) => [group.id, group])).values()],
    [pages],
  );
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const listEnd = listEndRef.current;
    if (!listEnd || !hasNextPage || isFetchingNextPage || isFetchNextPageError || isPlaceholderData) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(listEnd);
    return () => observer.disconnect();
  }, [fetchNextPage, groups.length, hasNextPage, isFetchNextPageError, isFetchingNextPage, isPlaceholderData]);

  const filters: Array<{ label: string; value: HeadGroupFilter }> = [
    { label: "All", value: "ALL" },
    { label: quotas ? `No instructor (${quotas.unassignedGroups})` : "No instructor", value: "UNASSIGNED" },
    { label: "Over quota", value: "OVER_QUOTA" },
    { label: "Not their preferred instructor", value: "NOT_PREFERRED" },
    { label: "Not registered", value: "NOT_REGISTERED" },
  ];

  function chooseFilter(value: HeadGroupFilter) {
    setFilter(value);
    setInstructor(null);
  }

  function showGroupsOf(load: InstructorGroupLoad, registered: boolean) {
    setFilter("ALL");
    setInstructor({ load, registered });
    openGroupsTab();
  }

  function openGroupsTab() {
    onTabChange("groups");
    document.getElementById(TABS_ID)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <AssignmentTabs onChange={onTabChange} tab={tab} ungroupedCount={ungroupedCount} />

      {/* Every panel stays mounted, so changing tabs keeps the search, chosen students and unsaved quotas. */}
      <AssignmentPanel active={tab} tab="groups">
        <Card>
          <CardHeader
            description="Open a group to choose its instructor, see its members with their FAP lecturers, or take a member out."
            title="Groups"
          />
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <TextInput
                aria-label="Search groups"
                fieldClassName="min-w-[200px] flex-1"
                icon={<Search size={16} />}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Group, project, student, FAP class or lecturer..."
                shellClassName="h-10!"
                value={search}
              />
              <div aria-label="Filter groups" className="flex flex-wrap gap-1" role="group">
                {filters.map((option) => (
                  <Button
                    aria-pressed={filter === option.value && !instructor}
                    key={option.value}
                    onClick={() => chooseFilter(option.value)}
                    size="sm"
                    variant={filter === option.value && !instructor ? "primary" : "secondary"}
                  >
                    {option.label}
                  </Button>
                ))}
                {instructor && (
                  <Button
                    aria-label={`Stop showing only groups ${instructor.registered ? "that registered" : "of"} ${instructor.load.instructorCode}`}
                    icon={<X size={14} />}
                    onClick={() => chooseFilter("ALL")}
                    size="sm"
                  >
                    {instructor.registered ? "Registered " : ""}{instructor.load.instructorCode}
                  </Button>
                )}
              </div>
            </div>

            {groupsQuery.isLoading ? (
              <LoadingState className="min-h-48" title="Loading groups" />
            ) : groupsQuery.isError && groups.length === 0 ? (
              <EmptyState description={errorMessage(groupsQuery.error)} title="Unable to load the groups" />
            ) : groups.length === 0 ? (
              <EmptyState
                description={
                  filter === "UNASSIGNED" && !debouncedSearch
                    ? "Every group has an instructor."
                    : filter === "OVER_QUOTA" && !debouncedSearch
                      ? "No instructor supervises more groups than their quota."
                      : filter === "NOT_PREFERRED" && !debouncedSearch
                        ? "No group has an instructor other than the one it registered."
                        : "Try another search or filter."
                }
                icon={<Users size={22} />}
                title="No groups here"
              />
            ) : (
              <div className="grid gap-2">
                <p className="m-0 text-sm text-muted">{total} {total === 1 ? "group" : "groups"}</p>
                <GroupTable groups={groups} onOpen={setOpenGroup} />
                <div aria-hidden="true" className="h-px" ref={listEndRef} />
                {isFetchingNextPage && (
                  <p aria-live="polite" className="m-0 flex min-h-10 items-center justify-center gap-2 text-sm text-muted">
                    <LoaderCircle className="animate-spin" size={16} />
                    Loading more groups...
                  </p>
                )}
                {isFetchNextPageError && (
                  <div className="grid justify-items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-center">
                    <p className="m-0 text-sm text-red-700">{errorMessage(groupsQuery.error)}</p>
                    <Button onClick={() => void fetchNextPage()} size="sm" variant="secondary">Retry</Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </AssignmentPanel>

      <AssignmentPanel active={tab} tab="ungrouped">
        <UngroupedStudentsCard
          {...scope}
          onGroupCreated={() => {
            setSearch("");
            chooseFilter("UNASSIGNED");
            openGroupsTab();
          }}
        />
      </AssignmentPanel>

      <AssignmentPanel active={tab} tab="settings">
        {quotasQuery.isLoading ? (
          <LoadingState title="Loading instructors" />
        ) : quotas ? (
          <GroupQuotaCard
            onShowGroups={(load) => showGroupsOf(load, false)}
            onShowRegistrations={(load) => showGroupsOf(load, true)}
            quotas={quotas}
          />
        ) : (
          <EmptyState description={errorMessage(quotasQuery.error)} title="Unable to load the quotas" />
        )}
        <RegistrationWindowCard {...scope} />
      </AssignmentPanel>

      {openGroup && (
        <HeadGroupDialog
          group={openGroup}
          instructors={quotas?.instructors ?? []}
          key={openGroup.id}
          onClose={() => setOpenGroup(null)}
        />
      )}
    </>
  );
}

function AssignmentTabs({ onChange, tab, ungroupedCount }: {
  onChange: (tab: AssignmentTab) => void;
  tab: AssignmentTab;
  ungroupedCount: number;
}) {
  const tabs: Array<{ count?: number; icon: ReactNode; id: AssignmentTab; label: string; shortLabel?: string }> = [
    { icon: <Users size={16} />, id: "groups", label: "Groups" },
    {
      count: ungroupedCount,
      icon: <UserPlus size={16} />,
      id: "ungrouped",
      label: "Students without a group",
      shortLabel: "No group",
    },
    {
      icon: <SlidersHorizontal size={16} />,
      id: "settings",
      label: "Quotas & registration",
      shortLabel: "Quotas",
    },
  ];
  return (
    // Sized by the room beside the sidebar, not by the screen: short names when the full ones do not fit.
    <div className="@container min-w-0 scroll-mt-20" id={TABS_ID}>
      <div
        aria-label="Group assignment sections"
        className="flex w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-border bg-surface p-1 [scrollbar-width:none] @min-[620px]:w-fit [&::-webkit-scrollbar]:hidden"
        role="tablist"
      >
        {tabs.map(({ count = 0, icon, id, label, shortLabel }) => (
          <button
            aria-controls={panelId(id)}
            aria-selected={tab === id}
            className={cn(
              "inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold whitespace-nowrap transition-[background,color,box-shadow] @min-[620px]:flex-none @min-[620px]:px-3",
              tab === id ? "bg-background text-foreground shadow-sm" : "text-muted hover:bg-background/70 hover:text-foreground",
            )}
            id={`${panelId(id)}-tab`}
            key={id}
            onClick={() => onChange(id)}
            role="tab"
            type="button"
          >
            <span className="hidden @min-[400px]:inline-flex">{icon}</span>
            {shortLabel ? (
              <>
                <span className="@max-[620px]:sr-only">{label}</span>
                <span aria-hidden="true" className="@min-[620px]:hidden">{shortLabel}</span>
              </>
            ) : label}
            {count > 0 && <Badge tone="warning">{count}</Badge>}
          </button>
        ))}
      </div>
    </div>
  );
}

function AssignmentPanel({ active, children, tab }: {
  active: AssignmentTab;
  children: ReactNode;
  tab: AssignmentTab;
}) {
  return (
    <div
      aria-labelledby={`${panelId(tab)}-tab`}
      className="grid min-w-0 gap-6"
      hidden={active !== tab}
      id={panelId(tab)}
      role="tabpanel"
    >
      {children}
    </div>
  );
}

/** On phones a field shows its label above the value. */
const groupCellClassName =
  "py-3 pr-4 align-middle max-[760px]:min-w-0 max-[760px]:p-0 max-[760px]:before:mb-1 max-[760px]:before:block max-[760px]:before:text-xs max-[760px]:before:text-muted max-[760px]:before:content-[attr(data-label)]";

/** A table on wide screens; on phones each group is a card. */
function GroupTable({ groups, onOpen }: { groups: HeadGroupDto[]; onOpen: (group: HeadGroupDto) => void }) {
  return (
    <table className="w-full table-fixed border-collapse text-sm max-[760px]:block">
      <thead className="max-[760px]:hidden">
        <tr className="border-b border-border text-left text-xs text-muted">
          <th className={cn(headCellClassName, "w-[30%]")}>Group</th>
          <th className={headCellClassName}>Instructor</th>
          <th className={headCellClassName}>Registered</th>
          <th className={headCellClassName}>Main FAP lecturer</th>
          <th className="w-24 py-2"><span className="sr-only">Action</span></th>
        </tr>
      </thead>
      <tbody className="max-[760px]:grid max-[760px]:gap-3">
        {groups.map((group) => (
          <tr
            className="border-border max-[760px]:grid max-[760px]:grid-cols-2 max-[760px]:gap-x-4 max-[760px]:gap-y-3.5 max-[760px]:rounded-xl max-[760px]:border max-[760px]:p-4 min-[761px]:border-b min-[761px]:last:border-0"
            key={group.id}
          >
            <td className="py-3 pr-4 align-middle max-[760px]:col-span-2 max-[760px]:p-0">
              <span className="font-semibold break-words text-foreground">{group.groupNo}. {group.name}</span>
              <span className="mt-0.5 block text-xs break-words text-muted">
                {group.projectName && group.projectName !== group.name && `${group.projectName} · `}
                {group.members.length} {group.members.length === 1 ? "member" : "members"}
              </span>
            </td>
            <td className={groupCellClassName} data-label="Instructor">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                {group.instructorId === null ? (
                  <Badge size="sm" tone="warning">Not assigned</Badge>
                ) : (
                  <span className="font-semibold text-foreground">{group.instructorCode}</span>
                )}
                {group.overQuota && <Badge size="sm" tone="danger">Over quota</Badge>}
              </span>
            </td>
            <td className={groupCellClassName} data-label="Registered">
              {group.registeredInstructorId === null ? (
                <span className="text-muted">—</span>
              ) : (
                <span className="break-words text-foreground">{group.registeredInstructorCode}</span>
              )}
            </td>
            <td className={cn(groupCellClassName, "max-[760px]:col-span-2")} data-label="Main FAP lecturer">
              <MainLecturer group={group} />
            </td>
            <td className="py-2 text-right align-middle max-[760px]:col-span-2 max-[760px]:p-0">
              <Button
                aria-label={`${group.instructorId === null ? "Assign" : "Reassign"} ${group.name}`}
                className={cn("w-full", group.instructorId !== null && "border-border!")}
                onClick={() => onOpen(group)}
                size="sm"
                variant={group.instructorId === null ? "primary" : "secondary"}
              >
                {group.instructorId === null ? "Assign" : "Reassign"}
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The lecturer who teaches most members; the group's dialog lists every member's lecturer. */
function MainLecturer({ group }: { group: HeadGroupDto }) {
  const lecturers = countLecturers(group);
  if (lecturers.length === 0) return <span className="text-muted">—</span>;
  const [{ code, count }, ...others] = lecturers;
  return (
    <span className="block" title={lecturers.map((item) => `${item.code}: ${item.count}`).join(", ")}>
      <span className="block break-words text-foreground">{code}</span>
      <span className="mt-0.5 block text-xs text-muted">
        {count} of {group.members.length} students
        {others.length > 0 && (
          <>
            {" · "}
            <span className="whitespace-nowrap">+{others.length} {others.length === 1 ? "other" : "others"}</span>
          </>
        )}
      </span>
    </span>
  );
}
