"use client";

import { TriangleAlert, UserMinus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ActionConfirmDialog, Badge, Button, ResponsiveDialog, Select } from "@/shared/components";
import { ApiError } from "@/shared/lib";

import {
  useAssignInstructorAsHead,
  useGroupGradedMilestones,
  useGroupInstructorPreview,
  useRemoveMemberAsHead,
  useUnassignInstructorAsHead,
} from "../hooks";
import type { HeadGroupDto, HeadGroupMemberDto, InstructorGroupLoad, MilestoneWorkDto } from "../types";

const KEPT_REASONS: Record<NonNullable<MilestoneWorkDto["reason"]>, string> = {
  ALREADY_HAS_WORK: "the new instructor already has work of this group there",
  DIFFERENT_MAX_SCORE: "the maximum scores differ",
  NO_MATCHING_MILESTONE: "the new instructor has no milestone with this title",
};

function loadLabel(load: InstructorGroupLoad) {
  const count = load.maxGroups === null ? `${load.currentGroups} groups` : `${load.currentGroups}/${load.maxGroups}`;
  return `${load.instructorCode ?? ""} · ${load.fullName ?? ""} (${count})`;
}

function FapLecturer({ member }: { member: HeadGroupMemberDto }) {
  if (!member.fapClass) {
    return <span className="text-xs text-muted">No FAP class</span>;
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs text-foreground">
      <span>FAP class {member.fapClass}</span>
      <span aria-hidden="true">·</span>
      <strong>{member.fapLecturerCode ?? "No lecturer"}</strong>
      {member.fapLecturerName && <span className="text-muted">{member.fapLecturerName}</span>}
      {member.fapLecturerCode && member.fapLecturerId === null && (
        <Badge size="sm" tone="warning">No matching instructor</Badge>
      )}
    </span>
  );
}

function WorkList({ items }: { items: MilestoneWorkDto[] }) {
  return (
    <ul className="m-0 grid gap-1 pl-5">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`}>
          {item.title}
          {item.graded ? " (graded)" : ""}
          {item.reason ? `: ${KEPT_REASONS[item.reason]}` : ""}
        </li>
      ))}
    </ul>
  );
}

/** Everything the head of subject needs to pick a group's instructor, and the picker itself. */
export function HeadGroupDialog({
  group,
  instructors,
  onClose,
}: {
  group: HeadGroupDto;
  instructors: InstructorGroupLoad[];
  onClose: () => void;
}) {
  const [instructorId, setInstructorId] = useState<number | null>(null);
  const [allowOverQuota, setAllowOverQuota] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [leaving, setLeaving] = useState<HeadGroupMemberDto | null>(null);
  const previewQuery = useGroupInstructorPreview(group.id, instructorId);
  const assignMutation = useAssignInstructorAsHead();
  const unassignMutation = useUnassignInstructorAsHead();
  const removeMemberMutation = useRemoveMemberAsHead();
  // Members can be taken out only until the first grade.
  const gradedMilestones = useGroupGradedMilestones(group.id).data?.data;
  const preview = instructorId === null ? undefined : previewQuery.data?.data;

  const lecturerIds = new Set(group.members.map((member) => member.fapLecturerId));
  const choices = instructors.filter((load) => load.active && load.instructorId !== group.instructorId);
  const registered = choices.find((load) => load.instructorId === group.registeredInstructorId);
  const unregistered = choices.filter((load) => load !== registered);
  const lecturers = unregistered.filter((load) => lecturerIds.has(load.instructorId));
  const others = unregistered.filter((load) => !lecturerIds.has(load.instructorId));
  const chosen = choices.find((load) => load.instructorId === instructorId);

  const facts: Array<[string, string]> = [
    ["Instructor", group.instructorId === null ? "Not assigned" : `${group.instructorName ?? ""} (${group.instructorCode ?? ""})`],
    [
      "Registered instructor",
      group.registeredInstructorId === null
        ? "None"
        : `${group.registeredInstructorName ?? ""} (${group.registeredInstructorCode ?? ""})`,
    ],
    ["Mentor", group.mentorNames.join(", ") || "Not assigned"],
    ["Research domain", group.researchDomain || "Not provided"],
    ["Members", String(group.members.length)],
  ];

  async function handleAssign() {
    if (instructorId === null) return;
    try {
      await assignMutation.mutateAsync({ allowOverQuota, groupId: group.id, instructorId });
      toast.success(`${group.name} is now supervised by ${chosen?.instructorCode ?? "the chosen instructor"}.`);
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to assign the group.");
      void previewQuery.refetch();
    }
  }

  if (removing) {
    return (
      <ActionConfirmDialog
        confirmLabel="Take back"
        description={`${group.instructorCode ?? "The instructor"} will no longer supervise ${group.name}, and any instructor below their quota can claim it. Existing grades are kept and go to the next instructor.`}
        onClose={() => setRemoving(false)}
        onConfirm={async () => {
          await unassignMutation.mutateAsync(group.id);
          toast.success(`${group.name} no longer has an instructor.`);
          onClose();
        }}
        title="Take this group back?"
      />
    );
  }

  if (leaving) {
    return (
      <ActionConfirmDialog
        confirmLabel="Remove"
        description={
          group.members.length === 1
            ? `${leaving.fullName} is the last member, so ${group.name} is deleted as well.`
            : `${leaving.fullName} leaves ${group.name} at once and is notified, as are the group's leader and instructor.${
              leaving.role === "LEADER" ? " The member who joined first becomes the new leader." : ""}`
        }
        onClose={() => setLeaving(null)}
        onConfirm={async () => {
          await removeMemberMutation.mutateAsync({ groupId: group.id, studentId: leaving.studentId });
          toast.success(`${leaving.fullName} is no longer in ${group.name}.`);
          onClose();
        }}
        pendingLabel="Removing..."
        title="Remove this member?"
      />
    );
  }

  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[720px]"
      closeLabel="Close group details"
      description={`${group.term} · ${group.courseCode} · Group ${group.groupNo}`}
      footer={
        <>
          {group.instructorId !== null && (
            <Button icon={<UserMinus size={16} />} onClick={() => setRemoving(true)} variant="secondary">
              Take back
            </Button>
          )}
          <Button
            disabled={!preview || previewQuery.isFetching || (preview.overQuota && !allowOverQuota) || assignMutation.isPending}
            onClick={() => void handleAssign()}
          >
            {assignMutation.isPending ? "Saving..." : group.instructorId === null ? "Assign group" : "Reassign group"}
          </Button>
        </>
      }
      mobileMode="fullscreen"
      onClose={onClose}
      title={group.name}
    >
      <div className="grid gap-5">
        <section className="grid gap-3">
          <Select
            id="head-group-instructor"
            label={group.instructorId === null ? "Assign to" : "Reassign to"}
            onChange={(event) => {
              setInstructorId(event.target.value ? Number(event.target.value) : null);
              setAllowOverQuota(false);
            }}
            value={instructorId ?? ""}
          >
            <option value="">Choose an instructor</option>
            {registered && (
              <optgroup label="Registered by the group">
                <option value={registered.instructorId}>{loadLabel(registered)}</option>
              </optgroup>
            )}
            {lecturers.length > 0 && (
              <optgroup label="FAP lecturers of the members">
                {lecturers.map((load) => (
                  <option key={load.instructorId} value={load.instructorId}>{loadLabel(load)}</option>
                ))}
              </optgroup>
            )}
            <optgroup label={registered || lecturers.length > 0 ? "Other instructors" : "Instructors"}>
              {others.map((load) => (
                <option key={load.instructorId} value={load.instructorId}>{loadLabel(load)}</option>
              ))}
            </optgroup>
          </Select>

          {instructorId !== null && previewQuery.isFetching && (
            <p className="m-0 text-sm text-muted">Checking the quota and existing grades...</p>
          )}
          {instructorId !== null && previewQuery.isError && !previewQuery.isFetching && (
            <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {previewQuery.error instanceof ApiError ? previewQuery.error.message : "Unable to check this instructor."}
            </p>
          )}
          {preview?.overQuota && (
            <label className="flex items-start gap-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
              <input
                checked={allowOverQuota}
                className="mt-0.5 size-4 shrink-0 accent-brand-primary"
                onChange={(event) => setAllowOverQuota(event.target.checked)}
                type="checkbox"
              />
              <span>
                {chosen?.instructorCode} already has {preview.currentGroups} of {preview.maxGroups} groups. Assign this
                group beyond the quota.
              </span>
            </label>
          )}
          {preview && preview.movedWork.length > 0 && (
            <div className="grid gap-1.5 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
              <strong>Moves to the new instructor</strong>
              <WorkList items={preview.movedWork} />
              <span className="text-xs text-muted">Submissions, contributions and grades. The new instructor can change them.</span>
            </div>
          )}
          {preview && preview.keptWork.length > 0 && (
            <div className="grid gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <strong className="flex items-center gap-2"><TriangleAlert size={16} /> Will no longer count</strong>
              <WorkList items={preview.keptWork} />
            </div>
          )}
        </section>

        <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border bg-background p-4 max-[340px]:grid-cols-1">
          {facts.map(([label, value]) => (
            <div className="min-w-0" key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="m-0 break-words text-sm font-medium text-foreground">{value}</dd>
            </div>
          ))}
        </dl>

        <section className="grid gap-2">
          <h3 className="m-0 text-sm font-bold text-foreground">Members and their FAP lecturers</h3>
          {gradedMilestones && gradedMilestones.length > 0 && (
            <p className="m-0 text-xs text-muted">This group is already graded, so its members can no longer be removed.</p>
          )}
          <ul className="m-0 grid list-none divide-y divide-border rounded-xl border border-border p-0">
            {group.members.map((member) => (
              <li className="flex min-w-0 items-start justify-between gap-3 px-3 py-2.5" key={member.studentId}>
                <div className="grid min-w-0 gap-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="min-w-0 break-words text-sm font-semibold text-foreground">{member.fullName}</span>
                    {member.role === "LEADER" && <Badge size="sm" tone="brand">Leader</Badge>}
                  </span>
                  <FapLecturer member={member} />
                  <span className="text-xs break-words text-muted">
                    {[member.studentCode, member.email, member.major].filter(Boolean).join(" · ")}
                  </span>
                </div>
                {gradedMilestones?.length === 0 && (
                  <Button
                    aria-label={`Remove ${member.fullName}`}
                    className="shrink-0"
                    icon={<X size={14} />}
                    onClick={() => setLeaving(member)}
                    size="sm"
                    variant="secondary"
                  >
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-1">
          <h3 className="m-0 text-sm font-bold text-foreground">Project</h3>
          <p className="m-0 break-words text-sm font-medium text-foreground">{group.projectName || "No project name yet."}</p>
          <p className="m-0 text-sm break-words whitespace-pre-line text-muted">
            {group.ideaDescription || "No idea description yet."}
          </p>
        </section>
      </div>
    </ResponsiveDialog>
  );
}
