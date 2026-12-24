"use client";

import { useState } from "react";
import { Send } from "lucide-react";

import { Badge, Button } from "@/shared/components";
import { ApiError, cn } from "@/shared/lib";

import {
  MAX_GROUP_MEMBERS,
  type GroupDetailDto,
  type GroupJoinRequestDto,
  type GroupSummaryDto,
} from "../../types";
import { formatGroupMentorContacts } from "../../utils/group-mentors";
import { RecruitmentNeeds } from "../recruitment-needs";

export type GroupAvailability =
  | { kind: "open"; openSpots: number }
  | { kind: "full" }
  | { kind: "closed" };

/** Whether a student can still ask to join: a locked or full group turns requests down. */
export function getGroupAvailability(group: {
  isLock: boolean;
  memberCount: number;
}): GroupAvailability {
  if (group.isLock) return { kind: "closed" };
  const openSpots = MAX_GROUP_MEMBERS - group.memberCount;
  return openSpots > 0 ? { kind: "open", openSpots } : { kind: "full" };
}

export function GroupStatusBadge({
  availability,
  requested = false,
}: {
  availability: GroupAvailability;
  requested?: boolean;
}) {
  if (requested) {
    return (
      <Badge size="sm" tone="warning">
        Requested
      </Badge>
    );
  }
  if (availability.kind === "open") {
    return (
      <Badge size="sm" tone="success">
        Open · {availability.openSpots}
      </Badge>
    );
  }
  return (
    <Badge size="sm" tone="neutral">
      {availability.kind === "full" ? "Full" : "Closed"}
    </Badge>
  );
}

/** Six dots, one per seat, filled for each member. */
export function MemberDots({ count }: { count: number }) {
  return (
    <span
      aria-label={`${count} of ${MAX_GROUP_MEMBERS} members`}
      className="inline-flex shrink-0 items-center gap-1"
      role="img"
    >
      <span aria-hidden="true" className="inline-flex gap-[3px]">
        {Array.from({ length: MAX_GROUP_MEMBERS }, (_, index) => (
          <span
            className={cn(
              "size-1.5 rounded-full",
              index < count ? "bg-brand-primary" : "bg-border",
            )}
            key={index}
          />
        ))}
      </span>
      <span aria-hidden="true" className="tabular-nums">
        {count}/{MAX_GROUP_MEMBERS}
      </span>
    </span>
  );
}

export function groupSubtitle(group: {
  courseCode: string;
  groupNo: string;
  term: string;
}) {
  return `${group.term} · ${group.courseCode} · #${group.groupNo}`;
}

export function toGroupSummary(group: GroupDetailDto): GroupSummaryDto {
  return {
    courseCode: group.courseCode,
    groupNo: group.groupNo,
    id: group.id,
    instructorAccountId: group.instructorAccountId,
    instructorCode: group.instructorCode,
    instructorId: group.instructorId,
    instructorName: group.instructorName,
    isLock: group.isLock,
    leaderName: group.leader?.fullName ?? null,
    memberCount: group.members.length,
    mentorAccountId: group.mentorAccountId,
    mentorCode: group.mentor?.mentorCode ?? null,
    mentorId: group.mentor?.id ?? null,
    mentorName: group.mentor?.fullName ?? null,
    mentors: group.mentors,
    name: group.name,
    projectName: group.projectName,
    recruitmentNeeds: group.recruitmentNeeds,
    requiredGpa: group.requiredGpa,
    selectedProblem: group.selectedProblem,
    status: group.status,
    studentReadOnly: group.studentReadOnly,
    targetGrade: group.targetGrade,
    term: group.term,
    termClosedAt: group.termClosedAt,
    termStatus: group.termStatus,
  };
}

function displayValue(value: string | number | null | undefined) {
  return value === null || value === undefined || value === "" ? "-" : value;
}

export function ProjectDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 280;

  return (
    <div className="grid justify-items-start gap-1">
      <p
        className={cn(
          "m-0 break-words whitespace-pre-line text-sm leading-relaxed text-muted",
          isLong && !expanded && "line-clamp-4",
        )}
      >
        {text}
      </p>
      {isLong && (
        <button
          className="border-0 bg-transparent p-0 text-sm font-semibold text-brand-primary"
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          <span className="text-sm">{expanded ? "Show less" : "Show more"}</span>
        </button>
      )}
    </div>
  );
}

/** Facts, project and recruitment needs of a group, shared by the side panel and the modal. */
export function GroupDetailBody({ group }: { group: GroupDetailDto }) {
  const facts: Array<[string, string | number]> = [
    ["Leader", displayValue(group.leader?.fullName)],
    ["Members", `${group.members.length}/${MAX_GROUP_MEMBERS}`],
    [
      "Instructor",
      group.instructorName
        ? `${group.instructorName}${group.instructorCode ? ` (${group.instructorCode})` : ""}`
        : "Not assigned",
    ],
    ["Mentors", displayValue(formatGroupMentorContacts(group) || null)],
    ["Required GPA", displayValue(group.requiredGpa)],
    ["Target grade", displayValue(group.targetGrade)],
  ];

  return (
    <div className="grid gap-4">
      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border bg-background p-4 max-[340px]:grid-cols-1">
        {facts.map(([label, value]) => (
          <div className="min-w-0" key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="m-0 break-words text-sm font-medium text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-bold text-foreground">Project</h3>
        <p className="m-0 break-words text-sm font-medium text-foreground">
          {group.projectName ?? "No project name yet."}
        </p>
        <ProjectDescription
          text={group.ideaDescription ?? "No idea description yet."}
        />
        {group.researchDomain && (
          <span className="break-words text-sm text-muted">
            Domain: {group.researchDomain}
          </span>
        )}
      </section>

      <RecruitmentNeeds needs={group.recruitmentNeeds} />
    </div>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

type JoinRequestPanelProps = {
  group: GroupDetailDto;
  onCancelRequest?: (request: GroupJoinRequestDto) => Promise<unknown>;
  onRequestJoin?: (group: GroupSummaryDto, message?: string) => Promise<unknown>;
  pendingRequest?: GroupJoinRequestDto | null;
};

/**
 * The join or cancel action. It sits pinned at the bottom of the side panel
 * and the modal, so it is always in reach without scrolling.
 */
export function JoinRequestPanel({
  group,
  onCancelRequest,
  onRequestJoin,
  pendingRequest,
}: JoinRequestPanelProps) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const availability = getGroupAvailability({
    isLock: group.isLock,
    memberCount: group.members.length,
  });

  async function run(action: () => Promise<unknown>) {
    setError("");
    setIsSubmitting(true);
    try {
      await action();
      setMessage("");
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!onRequestJoin) return null;

  let content;
  if (pendingRequest) {
    content = (
      <div className="flex flex-wrap items-center justify-between gap-3 max-[480px]:grid">
        <p className="m-0 min-w-0 break-words text-sm text-muted">
          Your request is pending. You can cancel it until the leader answers.
        </p>
        {onCancelRequest && (
          <Button
            className="max-[480px]:w-full"
            disabled={isSubmitting}
            onClick={() => void run(() => onCancelRequest(pendingRequest))}
            variant="secondary"
          >
            Cancel request
          </Button>
        )}
      </div>
    );
  } else if (availability.kind !== "open" || group.studentReadOnly) {
    content = (
      <p className="m-0 break-words text-sm text-muted">
        {availability.kind === "full"
          ? `This group already has ${MAX_GROUP_MEMBERS} members and cannot take new requests.`
          : availability.kind === "closed"
            ? "The department locked this group. To join it, send a request from My Groups."
            : "This term is closed, so join requests are turned off."}
      </p>
    );
  } else {
    content = (
      <div className="flex items-end gap-2 max-[480px]:grid">
        <textarea
          aria-label="Message to the leader"
          className={cn(
            "h-11 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 font-sans text-base text-foreground outline-0 transition-[border-color,box-shadow,height] duration-[160ms] focus:h-20 min-[761px]:text-sm",
            "focus:border-brand-secondary focus:shadow-[0_0_0_4px_rgba(237,161,47,0.12)]",
            message && "h-20",
          )}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Optional message to the leader"
          value={message}
        />
        <Button
          className="shrink-0 max-[480px]:w-full"
          disabled={isSubmitting}
          icon={<Send size={16} />}
          onClick={() =>
            void run(() =>
              onRequestJoin(toGroupSummary(group), message.trim() || undefined),
            )
          }
        >
          {isSubmitting ? "Sending..." : "Request to join"}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid w-full gap-2">
      {content}
      {error && (
        <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
