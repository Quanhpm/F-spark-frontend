"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  TextInput,
} from "@/shared/components";

import { useApproveMoveRequest, useMoveRequestInbox, useRejectMoveRequest } from "../hooks";
import type { GroupMoveRequestDto } from "../types/membership.types";
import { MoveRequestSteps } from "./move-request-steps";
import { textareaClassName } from "./move-request-text";

/** Requests to change groups that wait for this leader or instructor; hidden when there are none. */
export function MoveRequestInbox() {
  const inboxQuery = useMoveRequestInbox();
  const [approving, setApproving] = useState<GroupMoveRequestDto | null>(null);
  const [rejecting, setRejecting] = useState<GroupMoveRequestDto | null>(null);
  const requests = inboxQuery.data?.data ?? [];

  if (requests.length === 0 && !approving && !rejecting) return null;

  return (
    <Card>
      <CardHeader
        actions={<Badge tone="warning">{requests.length} waiting</Badge>}
        description="Groups are locked, so students need everyone's approval to change groups. The student moves with the last approval."
        title="Move requests"
      />
      <CardContent className="grid gap-3">
        {requests.map((request) => (
          <article
            aria-label={`Request from ${request.studentName}`}
            className="grid gap-3 rounded-xl border border-border bg-background p-4"
            key={request.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="grid min-w-0 gap-1">
                <strong className="text-sm break-words text-foreground">
                  {request.studentName}{" "}
                  <span className="font-medium text-muted">({request.studentCode})</span>
                </strong>
                <span className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
                  <span className="min-w-0 break-words">{request.source?.label ?? "No group"}</span>
                  <ArrowRight aria-label="to" className="shrink-0 text-muted" size={14} />
                  <span className="min-w-0 font-semibold break-words">{request.target.label}</span>
                </span>
                <span className="text-xs text-muted">{request.term} · {request.courseCode}</span>
              </div>
              <div className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:w-full max-[480px]:grid-cols-2">
                <Button icon={<X size={16} />} onClick={() => setRejecting(request)} size="sm" variant="secondary">
                  Reject
                </Button>
                <Button icon={<Check size={16} />} onClick={() => setApproving(request)} size="sm">
                  Approve
                </Button>
              </div>
            </div>
            <p className="m-0 text-sm break-words whitespace-pre-line text-muted">{request.reason}</p>
            <MoveRequestSteps steps={request.steps} />
          </article>
        ))}
      </CardContent>

      {approving && <ApproveDialog onClose={() => setApproving(null)} request={approving} />}
      {rejecting && <RejectDialog onClose={() => setRejecting(null)} request={rejecting} />}
    </Card>
  );
}

/** The share typed in, or null while it is not a percentage from 0 to 100 with at most two decimals. */
function parsePercent(value: string) {
  const text = value.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const percent = Number(text);
  return percent <= 100 ? percent : null;
}

function formatScore(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(value);
}

function ApproveDialog({ onClose, request }: { onClose: () => void; request: GroupMoveRequestDto }) {
  const approveMutation = useApproveMoveRequest();
  const milestones = request.gradedMilestones;
  const [percents, setPercents] = useState<Record<number, string>>(() =>
    Object.fromEntries(milestones.map((milestone) => [milestone.milestoneId, milestone.suggestedPercent?.toString() ?? ""])));
  const shares = milestones.map((milestone) => ({
    contributionPercent: parsePercent(percents[milestone.milestoneId]),
    milestoneId: milestone.milestoneId,
  }));
  const isComplete = shares.every((share) => share.contributionPercent !== null);

  async function approve() {
    const response = await approveMutation.mutateAsync({
      requestId: request.id,
      shares: shares.map((share) => ({ ...share, contributionPercent: share.contributionPercent ?? 0 })),
    });
    toast.success(
      response.data.status === "COMPLETED"
        ? `${request.studentName} is now in group ${request.target.label}.`
        : "Approved. The student moves once everyone has approved.",
    );
  }

  return (
    <ActionConfirmDialog
      confirmDisabled={!isComplete}
      confirmLabel="Approve"
      description={
        <>
          {request.studentName} {request.source ? `moves from ${request.source.label} to` : "joins"}{" "}
          <strong className="text-foreground">{request.target.label}</strong> once everyone has approved.
        </>
      }
      onClose={onClose}
      onConfirm={approve}
      pendingLabel="Approving..."
      title={request.source ? "Approve this move?" : "Approve this student?"}
      tone="default"
    >
      {milestones.length > 0 && (
        <div className="grid gap-3">
          <p className="m-0 text-sm leading-relaxed text-muted">
            The group is already graded for {milestones.length === 1 ? "this checkpoint" : "these checkpoints"}. Enter
            the student&apos;s contribution: their score is the group score × this percentage, before any moderation.
          </p>
          {milestones.map((milestone) => {
            const percent = parsePercent(percents[milestone.milestoneId]);
            return (
              <div
                className="grid grid-cols-[minmax(0,1fr)_120px] items-start gap-3 rounded-xl border border-border bg-background p-3"
                key={milestone.milestoneId}
              >
                <div className="grid min-w-0 gap-1">
                  <span className="text-sm font-semibold break-words text-foreground">{milestone.title}</span>
                  <span className="text-xs text-muted">
                    Group score {formatScore(milestone.groupScore)} / {formatScore(milestone.maxScore)}
                  </span>
                  <span aria-live="polite" className="text-xs font-semibold text-foreground">
                    {percent === null
                      ? "Enter 0 to 100"
                      : `Student gets ${formatScore((milestone.groupScore * percent) / 100)} (${percent}%)`}
                  </span>
                </div>
                <TextInput
                  aria-label={`Contribution for ${milestone.title}, percent`}
                  inputMode="decimal"
                  onChange={(event) =>
                    setPercents((current) => ({ ...current, [milestone.milestoneId]: event.target.value }))}
                  placeholder="%"
                  value={percents[milestone.milestoneId]}
                />
              </div>
            );
          })}
        </div>
      )}
    </ActionConfirmDialog>
  );
}

function RejectDialog({ onClose, request }: { onClose: () => void; request: GroupMoveRequestDto }) {
  const rejectMutation = useRejectMoveRequest();
  const [reason, setReason] = useState("");

  return (
    <ActionConfirmDialog
      confirmLabel="Reject"
      description={`${request.studentName} stays where they are and is told about it. The request ends here.`}
      onClose={onClose}
      onConfirm={() => rejectMutation.mutateAsync({ reason: reason.trim(), requestId: request.id })}
      pendingLabel="Rejecting..."
      title="Reject this request?"
    >
      <label className="grid gap-1.5 text-sm font-semibold text-foreground">
        Reason (optional)
        <textarea
          className={textareaClassName}
          maxLength={500}
          onChange={(event) => setReason(event.target.value)}
          value={reason}
        />
      </label>
    </ActionConfirmDialog>
  );
}
