"use client";

import { Check, Search, UserCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError, cn, formatVietnamDateTime } from "@/shared/lib";

import { useInstructorRegistration, useSaveInstructorRegistration } from "../../hooks";
import type {
  GroupInstructorRegistrationDto,
  InstructorOptionDto,
} from "../../types/instructor-registration.types";
import { ConfirmDialog } from "./confirm-dialog";

function instructorLabel(instructor: InstructorOptionDto) {
  return `${instructor.fullName ?? ""}${instructor.instructorCode ? ` (${instructor.instructorCode})` : ""}`.trim();
}

/**
 * The instructor the group would like to grade its checkpoints. The leader chooses while the head of
 * subject keeps registration open; hidden when it is closed and the group registered nobody.
 */
export function InstructorRegistrationCard({ groupId }: { groupId: number }) {
  const registrationQuery = useInstructorRegistration(groupId);
  const saveMutation = useSaveInstructorRegistration(groupId);
  const [isPicking, setIsPicking] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const registration = registrationQuery.data?.data;

  if (!registration || (!registration.open && !registration.registered)) return null;
  const { canEdit, closesAt, fulfilled, open, registered } = registration;

  return (
    <Card>
      <CardHeader
        actions={
          <Badge tone={open ? "success" : "neutral"}>
            {open ? "Registration open" : "Registration closed"}
          </Badge>
        }
        description={
          open
            ? `Optional. The leader can register one instructor for the group${closesAt ? ` until ${formatVietnamDateTime(closesAt)} (Vietnam time)` : ""}.`
            : "The registration can no longer be changed."
        }
        title="Group's preferred instructor"
      />
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">
          <div className="grid min-w-0 gap-1">
            <span className="text-xs text-muted">Registered instructor</span>
            <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
              <span className="min-w-0 break-words">
                {registered ? instructorLabel(registered) : "Nobody yet"}
              </span>
              {registered && (
                <Badge size="sm" tone={fulfilled ? "success" : "warning"}>
                  {fulfilled ? "Granted" : "Under consideration"}
                </Badge>
              )}
            </span>
          </div>
          {canEdit && (
            <div className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:w-full">
              {registered && (
                <Button onClick={() => setIsCancelling(true)} variant="secondary">
                  Cancel registration
                </Button>
              )}
              <Button icon={<UserCheck size={16} />} onClick={() => setIsPicking(true)}>
                {registered ? "Change instructor" : "Register an instructor"}
              </Button>
            </div>
          )}
        </div>
        <p className="m-0 text-sm text-muted">
          Registering does not guarantee that this instructor will grade your checkpoints. The department
          will consider it and meet it as far as it can.
          {open && !canEdit && " Only the group leader can register."}
        </p>
      </CardContent>

      {isPicking && canEdit && (
        <InstructorPickerDialog
          isSaving={saveMutation.isPending}
          onClose={() => setIsPicking(false)}
          onSave={async (instructor) => {
            await saveMutation.mutateAsync(instructor.instructorId);
            toast.success(`Your group registered ${instructorLabel(instructor)}.`);
            setIsPicking(false);
          }}
          registration={registration}
        />
      )}
      {isCancelling && canEdit && registered && (
        <ConfirmDialog
          confirmLabel="Cancel registration"
          description={`${instructorLabel(registered)} will no longer be registered for your group. You can register again while registration is open.`}
          onClose={() => setIsCancelling(false)}
          onConfirm={() => saveMutation.mutateAsync(null)}
          title="Cancel this registration?"
          tone="danger"
        />
      )}
    </Card>
  );
}

function InstructorPickerDialog({
  isSaving,
  onClose,
  onSave,
  registration,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSave: (instructor: InstructorOptionDto) => Promise<void>;
  registration: GroupInstructorRegistrationDto;
}) {
  const registeredId = registration.registered?.instructorId ?? null;
  const [search, setSearch] = useState("");
  const [chosenId, setChosenId] = useState(registeredId);
  const [error, setError] = useState("");
  const term = search.trim().toLowerCase();
  const matches = registration.instructors.filter(
    (instructor) => !term || instructorLabel(instructor).toLowerCase().includes(term),
  );
  const chosen = registration.instructors.find((instructor) => instructor.instructorId === chosenId);

  async function handleSave() {
    if (!chosen) return;
    setError("");
    try {
      await onSave(chosen);
    } catch (saveError) {
      setError(
        saveError instanceof ApiError ? saveError.message : "Something went wrong. Please try again.",
      );
    }
  }

  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[560px]"
      closeLabel="Close instructor list"
      description="Choose the one instructor your group would like to grade its checkpoints."
      footer={
        <>
          <Button onClick={onClose} variant="secondary">Close</Button>
          <Button
            disabled={!chosen || chosenId === registeredId || isSaving}
            onClick={() => void handleSave()}
          >
            {isSaving ? "Saving..." : chosen && chosenId !== registeredId ? `Register ${chosen.instructorCode ?? ""}`.trim() : "Register"}
          </Button>
        </>
      }
      mobileMode="fullscreen"
      onClose={onClose}
      title={registeredId === null ? "Register an instructor" : "Change instructor"}
    >
      <div className="grid gap-3">
        {error && (
          <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <TextInput
          aria-label="Search instructors"
          icon={<Search size={16} />}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name or code..."
          value={search}
        />
        {matches.length === 0 ? (
          <p className="m-0 py-6 text-center text-sm text-muted">No instructor matches your search.</p>
        ) : (
          <ul className="m-0 grid max-h-[46dvh] list-none divide-y divide-border overflow-y-auto rounded-xl border border-border p-0 max-[760px]:max-h-none">
            {matches.map((instructor) => {
              const isChosen = instructor.instructorId === chosenId;
              return (
                <li key={instructor.instructorId}>
                  <button
                    aria-pressed={isChosen}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 border-0 px-3.5 py-2 text-left outline-none focus-visible:bg-brand-primary/[0.06]",
                      isChosen ? "bg-brand-primary/[0.06]" : "bg-transparent hover:bg-background",
                    )}
                    onClick={() => setChosenId(instructor.instructorId)}
                    type="button"
                  >
                    <span className="grid min-w-0">
                      <span className="text-sm font-semibold break-words text-foreground">{instructor.fullName}</span>
                      <span className="text-xs text-muted">{instructor.instructorCode}</span>
                    </span>
                    {isChosen && <Check className="shrink-0 text-brand-primary" size={17} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ResponsiveDialog>
  );
}
