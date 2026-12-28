"use client";

import { Search, UserCheck, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { MAX_GROUP_MEMBERS } from "@/modules/groups";
import { Badge, Button, Card, CardContent, CardHeader, EmptyState, LoadingState, TextInput } from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import { useUngroupedCourseStudents } from "../hooks";
import type { CourseHeadScope, UngroupedStudentDto } from "../types";
import { AddToGroupDialog } from "./add-to-group-dialog";
import { CreateGroupDialog } from "./create-group-dialog";

/** Students of the course nobody took into a group; the head of subject finds one for them. */
export function UngroupedStudentsCard({ onGroupCreated, ...scope }: CourseHeadScope & { onGroupCreated: () => void }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [includeWithoutClass, setIncludeWithoutClass] = useState(false);
  // Kept as whole students, so they stay chosen while the search shows others.
  const [chosen, setChosen] = useState<UngroupedStudentDto[]>([]);
  const [dialog, setDialog] = useState<"add" | "create" | null>(null);
  const query = useUngroupedCourseStudents({ ...scope, includeWithoutClass, search: debouncedSearch || undefined });
  const pages = query.data?.pages;
  const total = pages?.at(-1)?.data.totalElements ?? 0;
  const students = useMemo(
    () => [...new Map(pages?.flatMap((page) => page.data.content).map((student) => [student.studentId, student])).values()],
    [pages],
  );
  const chosenIds = new Set(chosen.map((student) => student.studentId));
  const tooMany = chosen.length > MAX_GROUP_MEMBERS;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  function toggle(student: UngroupedStudentDto) {
    setChosen((current) =>
      current.some((item) => item.studentId === student.studentId)
        ? current.filter((item) => item.studentId !== student.studentId)
        : [...current, student]);
  }

  function finish(message: string) {
    toast.success(message);
    setChosen([]);
    setDialog(null);
  }

  return (
    <Card>
      <CardHeader
        actions={query.isSuccess && !debouncedSearch && !includeWithoutClass
          ? <Badge tone={total > 0 ? "warning" : "success"}>{total}</Badge>
          : undefined}
        description="Choose students to put into a new group or one with room left. They join at once and are notified, even while groups are locked."
        title="Students without a group"
      />
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <TextInput
            aria-label="Search students without a group"
            fieldClassName="min-w-[200px] flex-1"
            icon={<Search size={16} />}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, student code, email, FAP class or lecturer..."
            shellClassName="h-10!"
            value={search}
          />
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              checked={includeWithoutClass}
              className="size-4 shrink-0 accent-brand-primary"
              onChange={(event) => setIncludeWithoutClass(event.target.checked)}
              type="checkbox"
            />
            Include students without a FAP class
          </label>
        </div>
        {includeWithoutClass && (
          <p className="m-0 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            Without a FAP class it is not known whether a student takes {scope.courseCode}. Check before adding them.
          </p>
        )}

        {query.isLoading ? (
          <LoadingState className="min-h-32" title="Loading students" />
        ) : query.isError && students.length === 0 ? (
          <EmptyState
            description={query.error instanceof ApiError ? query.error.message : "Something went wrong. Please try again."}
            title="Unable to load the students"
          />
        ) : students.length === 0 ? (
          <EmptyState
            className="min-h-32"
            description={debouncedSearch
              ? "Try another search, or include students without a FAP class."
              : `Every student with a FAP class of ${scope.courseCode} is in a group.`}
            icon={<UserCheck size={22} />}
            title={debouncedSearch ? "No students found" : "Everyone has a group"}
          />
        ) : (
          <div className="grid gap-2">
            <ul className="m-0 grid max-h-[420px] list-none divide-y divide-border overflow-y-auto rounded-xl border border-border p-0">
              {students.map((student) => (
                <li key={student.studentId}>
                  <label
                    className={cn(
                      "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-3 py-2.5 hover:bg-background",
                      chosenIds.has(student.studentId) && "bg-[#fff3ed] hover:bg-[#fff3ed]",
                    )}
                  >
                    <input
                      aria-label={`Choose ${student.fullName}`}
                      checked={chosenIds.has(student.studentId)}
                      className="mt-0.5 size-4 shrink-0 accent-brand-primary"
                      onChange={() => toggle(student)}
                      type="checkbox"
                    />
                    <span className="grid min-w-0 gap-0.5">
                      <span className="text-sm font-semibold break-words text-foreground">{student.fullName}</span>
                      <span className="text-xs break-words text-muted">
                        {[student.studentCode, student.email, student.major].filter(Boolean).join(" · ")}
                      </span>
                      <span className="text-xs break-words text-foreground">
                        {student.fapClass
                          ? `FAP class ${student.fapClass} · ${student.fapLecturerCode ?? "No lecturer"}`
                          : "No FAP class"}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {query.hasNextPage && (
              <Button
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
                size="sm"
                variant="secondary"
              >
                {query.isFetchingNextPage ? "Loading..." : `Show more (${students.length} of ${total})`}
              </Button>
            )}
          </div>
        )}

        {(students.length > 0 || chosen.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span aria-live="polite" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {chosen.length === 0 ? "No students chosen" : `${chosen.length} chosen`}
              {chosen.length > 0 && (
                <Button onClick={() => setChosen([])} size="sm" variant="ghost">Clear</Button>
              )}
              {tooMany && <span className="text-red-600">A group has at most {MAX_GROUP_MEMBERS} members.</span>}
            </span>
            <span className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:w-full max-[480px]:grid-cols-2">
              <Button
                disabled={chosen.length === 0 || tooMany}
                icon={<UserPlus size={16} />}
                onClick={() => setDialog("add")}
                size="sm"
                variant="secondary"
              >
                Add to a group
              </Button>
              <Button
                disabled={chosen.length === 0 || tooMany}
                icon={<Users size={16} />}
                onClick={() => setDialog("create")}
                size="sm"
              >
                Create group
              </Button>
            </span>
          </div>
        )}
      </CardContent>

      {dialog === "create" && (
        <CreateGroupDialog
          {...scope}
          onClose={() => setDialog(null)}
          onCreated={(group) => {
            finish(`Group ${group.groupNo}. ${group.name} was created. Choose its instructor in the list below.`);
            onGroupCreated();
          }}
          students={chosen}
        />
      )}
      {dialog === "add" && (
        <AddToGroupDialog
          {...scope}
          onAdded={(group) => finish(`${chosen.length === 1 ? chosen[0].fullName : `${chosen.length} students`} joined group ${group.groupNo}. ${group.name}.`)}
          onClose={() => setDialog(null)}
          students={chosen}
        />
      )}
    </Card>
  );
}
