"use client";

import { ArrowRightLeft, Check, Lock, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import { useCancelMoveRequest, useCreateMoveRequest, useMoveTargets, useMyMoveRequests } from "../../hooks";
import type { GroupMoveRequestDto, LockedCourseDto } from "../../types/membership.types";
import { MoveRequestSteps } from "../move-request-steps";
import { textareaClassName } from "../move-request-text";

type Course = LockedCourseDto & { locked: boolean; request?: GroupMoveRequestDto };

/** The student's way to change or join a group while an admin keeps a course locked. */
export function MyMoveRequests() {
  const myQuery = useMyMoveRequests();
  const cancelMutation = useCancelMoveRequest();
  const [choosing, setChoosing] = useState<Course | null>(null);
  const [cancelling, setCancelling] = useState<GroupMoveRequestDto | null>(null);
  const data = myQuery.data?.data;
  if (!data) return null;

  // Newest first, so the first match is the latest request of the course.
  const latest = (term: string, courseCode: string) =>
    data.requests.find((request) => request.term === term && request.courseCode === courseCode);
  const courses: Course[] = data.lockedCourses.map((course) => ({
    ...course,
    locked: true,
    request: latest(course.term, course.courseCode),
  }));
  // A request sent while the course was locked goes on after it is unlocked.
  data.requests
    .filter((request) => request.status === "PENDING")
    .filter((request) => !courses.some((course) => course.term === request.term && course.courseCode === request.courseCode))
    .forEach((request) =>
      courses.push({
        courseCode: request.courseCode,
        currentGroupId: request.source?.id ?? null,
        locked: false,
        request,
        term: request.term,
      }));

  return (
    <>
      {courses.map((course) => {
        const pending = course.request?.status === "PENDING" ? course.request : null;
        const rejected = course.request?.status === "REJECTED" ? course.request : null;
        const hasGroup = course.currentGroupId !== null;
        return (
          <Card key={`${course.term} ${course.courseCode}`}>
            <CardHeader
              actions={
                course.locked ? (
                  <Badge tone="neutral"><Lock aria-hidden="true" size={12} /> Locked by the department</Badge>
                ) : undefined
              }
              description={
                pending
                  ? "Everyone below has to approve. You move as soon as the last one does."
                  : hasGroup
                    ? "To change groups, send a request: your instructor, then the new group's instructor and leader have to approve."
                    : "New groups can no longer be created. Send a request to join one: its instructor and leader have to approve."
              }
              title={`${course.courseCode} · ${hasGroup ? "Change group" : "Join a group"}`}
            />
            <CardContent className="grid gap-4">
              {pending ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="m-0 min-w-0 text-sm break-words text-foreground">
                      You asked to {pending.source ? "move to" : "join"} <strong>{pending.target.label}</strong>.
                    </p>
                    <Button className="max-[480px]:w-full" onClick={() => setCancelling(pending)} size="sm" variant="secondary">
                      Cancel request
                    </Button>
                  </div>
                  <MoveRequestSteps steps={pending.steps} />
                </>
              ) : (
                <>
                  {rejected && (
                    <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-700">
                      Your last request, to {rejected.target.label}, was rejected
                      {rejected.rejectedBy ? ` by ${rejected.rejectedBy}` : ""}
                      {rejected.rejectionReason ? `: ${rejected.rejectionReason}` : "."}
                    </p>
                  )}
                  <Button
                    className="justify-self-start max-[480px]:w-full"
                    icon={<ArrowRightLeft size={16} />}
                    onClick={() => setChoosing(course)}
                  >
                    {hasGroup ? "Request to move" : "Request to join"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        );
      })}

      {choosing && <MoveRequestDialog course={choosing} onClose={() => setChoosing(null)} />}
      {cancelling && (
        <ActionConfirmDialog
          confirmLabel="Cancel request"
          description={`Your request for ${cancelling.target.label} ends, including the approvals it already has.`}
          onClose={() => setCancelling(null)}
          onConfirm={() => cancelMutation.mutateAsync(cancelling.id)}
          pendingLabel="Canceling..."
          title="Cancel this request?"
        />
      )}
    </>
  );
}

function MoveRequestDialog({ course, onClose }: { course: Course; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [targetId, setTargetId] = useState<number | null>(null);
  const [targetName, setTargetName] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const createMutation = useCreateMoveRequest();
  const targetsQuery = useMoveTargets({
    courseCode: course.courseCode,
    search: appliedSearch || undefined,
    term: course.term,
  });
  const targets = targetsQuery.data?.pages.flatMap((page) => page.data.content) ?? [];
  const moves = course.currentGroupId !== null;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setAppliedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  async function send() {
    if (targetId === null) return;
    setError("");
    try {
      await createMutation.mutateAsync({ reason: reason.trim(), targetGroupId: targetId });
      toast.success("Request sent. You will be notified when it is answered.");
      onClose();
    } catch (sendError) {
      setError(sendError instanceof ApiError ? sendError.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[620px]"
      closeOnBackdrop={!createMutation.isPending}
      description={`${course.term} · ${course.courseCode}. Choose the group and say why.`}
      footer={
        <>
          <Button disabled={createMutation.isPending} onClick={onClose} variant="secondary">Close</Button>
          <Button
            disabled={targetId === null || !reason.trim() || createMutation.isPending}
            onClick={() => void send()}
          >
            {createMutation.isPending ? "Sending..." : "Send request"}
          </Button>
        </>
      }
      mobileMode="fullscreen"
      onClose={onClose}
      title={moves ? "Request to move" : "Request to join"}
    >
      <div className="grid gap-3">
        <TextInput
          aria-label="Search groups"
          icon={<Search size={16} />}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Group, number, leader or instructor"
          value={search}
        />
        {targetsQuery.isPending ? (
          <p className="m-0 py-6 text-center text-sm text-muted">Loading groups...</p>
        ) : targetsQuery.isError ? (
          <p className="m-0 py-6 text-center text-sm text-red-700">Unable to load the groups. Please try again.</p>
        ) : targets.length === 0 ? (
          <p className="m-0 py-6 text-center text-sm text-muted">No group matches your search.</p>
        ) : (
          <ul className="m-0 grid max-h-[36dvh] list-none divide-y divide-border overflow-y-auto rounded-xl border border-border p-0">
            {targets.map((target) => {
              const isFull = target.memberCount >= target.maxMembers;
              const isChosen = target.id === targetId;
              return (
                <li key={target.id}>
                  <button
                    aria-pressed={isChosen}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 border-0 px-3.5 py-2 text-left outline-none focus-visible:bg-brand-primary/[0.06] disabled:opacity-60",
                      isChosen ? "bg-brand-primary/[0.06]" : "bg-transparent enabled:hover:bg-background",
                    )}
                    disabled={isFull}
                    onClick={() => {
                      setTargetId(target.id);
                      setTargetName(`${target.groupNo} · ${target.name}`);
                    }}
                    type="button"
                  >
                    <span className="grid min-w-0 gap-0.5">
                      <span className="text-sm font-semibold break-words text-foreground">
                        {target.groupNo} · {target.name}
                      </span>
                      <span className="text-xs break-words text-muted">
                        Instructor: {target.instructorName ?? "not assigned"} · Leader: {target.leaderName}
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted">
                      {isFull ? "Full" : `${target.memberCount}/${target.maxMembers}`}
                      {isChosen && <Check className="text-brand-primary" size={17} />}
                    </span>
                  </button>
                </li>
              );
            })}
            {targetsQuery.hasNextPage && (
              <li className="grid p-2">
                <Button
                  disabled={targetsQuery.isFetchingNextPage}
                  onClick={() => void targetsQuery.fetchNextPage()}
                  size="sm"
                  variant="ghost"
                >
                  {targetsQuery.isFetchingNextPage ? "Loading..." : "Show more groups"}
                </Button>
              </li>
            )}
          </ul>
        )}
        <p aria-live="polite" className="m-0 text-sm text-muted">
          {targetId === null ? "No group chosen yet." : <>Chosen: <strong className="text-foreground">{targetName}</strong></>}
        </p>
        <label className="grid gap-1.5 text-sm font-semibold text-foreground">
          Reason
          <textarea
            className={textareaClassName}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Everyone who has to approve reads this"
            value={reason}
          />
        </label>
        {error && (
          <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>
        )}
      </div>
    </ResponsiveDialog>
  );
}
