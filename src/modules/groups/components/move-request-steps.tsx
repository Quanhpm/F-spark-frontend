import { Check, Clock3, Hourglass } from "lucide-react";

import { cn, formatVietnamDateTime } from "@/shared/lib";

import type { GroupMoveStepDto } from "../types/membership.types";

const STEP_LABELS: Record<GroupMoveStepDto["step"], string> = {
  SOURCE_INSTRUCTOR: "Current instructor",
  TARGET_INSTRUCTOR: "New group's instructor",
  TARGET_LEADER: "New group's leader",
};

/** Everyone who has to approve a request, and how far it is. */
export function MoveRequestSteps({ steps }: { steps: GroupMoveStepDto[] }) {
  return (
    <ol aria-label="Approvals" className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2 p-0">
      {steps.map((step) => (
        <li
          className={cn(
            "flex min-w-0 items-start gap-2 rounded-xl border bg-surface px-3 py-2",
            step.state === "WAITING" ? "border-brand-secondary" : "border-border",
          )}
          key={step.step}
        >
          <span
            className={cn(
              "mt-0.5 shrink-0",
              step.state === "APPROVED" ? "text-green-700" : step.state === "WAITING" ? "text-brand-primary" : "text-muted",
            )}
          >
            {step.state === "APPROVED" ? <Check size={15} /> : step.state === "WAITING" ? <Clock3 size={15} /> : <Hourglass size={15} />}
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className="text-xs text-muted">
              {STEP_LABELS[step.step]}
              {step.headOfSubject && " (head of subject)"}
            </span>
            <span className="text-sm font-semibold break-words text-foreground">{step.person ?? "Nobody assigned yet"}</span>
            <span className="text-xs text-muted">
              {step.state === "APPROVED"
                ? `Approved${step.approvedAt ? ` ${formatVietnamDateTime(step.approvedAt)}` : ""}`
                : step.state === "WAITING"
                  ? "Waiting for approval"
                  : "After the current instructor"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
