"use client";

import { useState } from "react";

import { ActionConfirmDialog, Select, TextInput } from "@/shared/components";

import { useCreateGroupAsHead } from "../hooks";
import type { CourseHeadScope, HeadGroupMembershipDto, UngroupedStudentDto } from "../types";

/** A new group of the chosen students; its instructor is chosen afterwards like for any other group. */
export function CreateGroupDialog({
  courseCode,
  onClose,
  onCreated,
  students,
  term,
}: CourseHeadScope & {
  onClose: () => void;
  onCreated: (group: HeadGroupMembershipDto) => void;
  students: UngroupedStudentDto[];
}) {
  const createMutation = useCreateGroupAsHead();
  const [name, setName] = useState("");
  const [leaderId, setLeaderId] = useState(students[0].studentId);

  return (
    <ActionConfirmDialog
      confirmDisabled={name.trim() === ""}
      confirmLabel="Create group"
      description={`${term} · ${courseCode} · ${students.length} ${students.length === 1 ? "student" : "students"}. They join at once and are notified.`}
      onClose={onClose}
      onConfirm={async () => {
        const response = await createMutation.mutateAsync({
          courseCode,
          leaderId,
          name: name.trim(),
          studentIds: students.map((student) => student.studentId),
          term,
        });
        onCreated(response.data);
      }}
      pendingLabel="Creating..."
      title="Create a group"
      tone="default"
    >
      <TextInput
        id="head-new-group-name"
        label="Group name"
        maxLength={255}
        onChange={(event) => setName(event.target.value)}
        required
        value={name}
      />
      <Select
        id="head-new-group-leader"
        label="Group leader"
        onChange={(event) => setLeaderId(Number(event.target.value))}
        value={leaderId}
      >
        {students.map((student) => (
          <option key={student.studentId} value={student.studentId}>
            {student.fullName} ({student.studentCode})
          </option>
        ))}
      </Select>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-medium text-foreground">Members</span>
        <ul className="m-0 grid list-disc gap-1 pl-5 text-sm text-foreground">
          {students.map((student) => (
            <li className="break-words" key={student.studentId}>{student.fullName} ({student.studentCode})</li>
          ))}
        </ul>
      </div>
    </ActionConfirmDialog>
  );
}
