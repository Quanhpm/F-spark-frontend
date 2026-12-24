"use client";

import { DoorClosed, DoorOpen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge, Button, Card, CardContent, CardHeader, DateTimeInput } from "@/shared/components";
import {
  ApiError,
  formatVietnamDateTime,
  fromVietnamDateTimeLocal,
  toVietnamDateTimeLocal,
} from "@/shared/lib";

import { useRegistrationWindow, useSaveRegistrationWindow } from "../hooks";
import type { CourseHeadScope } from "../types";

/** The head of subject opens and closes the registration of instructors by group leaders. */
export function RegistrationWindowCard({ courseCode, term }: CourseHeadScope) {
  const windowQuery = useRegistrationWindow({ courseCode, term });
  const saveMutation = useSaveRegistrationWindow();
  // The deadline being edited; null follows what is saved.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const current = windowQuery.data?.data;

  if (!current) {
    return windowQuery.isError ? (
      <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {windowQuery.error instanceof ApiError ? windowQuery.error.message : "Unable to load the instructor registration."}
      </p>
    ) : null;
  }

  const saved = current.closesAt ? toVietnamDateTimeLocal(current.closesAt) : "";
  const deadline = draft ?? saved;

  async function save(open: boolean) {
    const closesAt = open && deadline ? fromVietnamDateTimeLocal(deadline) : null;
    if (open && deadline && (!closesAt || new Date(closesAt) <= new Date())) {
      setError("Choose a deadline in the future.");
      return;
    }
    setError("");
    try {
      await saveMutation.mutateAsync({ closesAt, courseCode, open, term });
      setDraft(null);
      toast.success(open ? `Instructor registration is open for ${courseCode}.` : `Instructor registration is closed for ${courseCode}.`);
    } catch (saveError) {
      toast.error(saveError instanceof ApiError ? saveError.message : "Unable to save the registration.");
    }
  }

  return (
    <Card>
      <CardHeader
        actions={
          <Badge tone={current.open ? "success" : "neutral"}>{current.open ? "Open" : "Closed"}</Badge>
        }
        description="While it is open, each group leader may register one instructor they would like to grade their checkpoints. It is only a wish: nothing is assigned and no quota is used."
        title="Instructor registration by groups"
      />
      <CardContent className="grid gap-3">
        <p className="m-0 text-sm text-foreground">
          {current.open
            ? current.closesAt
              ? `Open until ${formatVietnamDateTime(current.closesAt)} (Vietnam time).`
              : "Open until you close it."
            : "Groups cannot register or change their registration. Registrations already made are kept."}
        </p>
        <div className="flex flex-wrap items-start gap-3">
          <DateTimeInput
            error={error}
            fieldClassName="w-full min-[481px]:w-[260px]"
            hint="Closes by itself, Vietnam time"
            id="registration-deadline"
            label="Deadline (optional)"
            min={toVietnamDateTimeLocal(new Date())}
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
            shellClassName="h-10!"
            value={deadline}
          />
          {/* Lines the buttons up with the input below its label. */}
          <div className="flex flex-wrap gap-2 min-[481px]:pt-[27px] max-[480px]:grid max-[480px]:w-full">
            {current.open ? (
              <>
                <Button disabled={deadline === saved || saveMutation.isPending} onClick={() => void save(true)}>
                  Save deadline
                </Button>
                <Button
                  disabled={saveMutation.isPending}
                  icon={<DoorClosed size={16} />}
                  onClick={() => void save(false)}
                  variant="secondary"
                >
                  Close registration
                </Button>
              </>
            ) : (
              <Button disabled={saveMutation.isPending} icon={<DoorOpen size={16} />} onClick={() => void save(true)}>
                Open registration
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
