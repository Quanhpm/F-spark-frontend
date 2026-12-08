"use client";

import { Crown } from "lucide-react";
import { toast } from "sonner";

import { useAdminUsers } from "@/modules/users";
import { Card, CardContent, CardHeader, EmptyState, LoadingState, Select } from "@/shared/components";
import { ApiError } from "@/shared/lib";

import { useAssignCourseHead, useCourseHeads } from "../hooks";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Admin picks one head of subject per course; it applies to every term. */
export function CourseHeadsCard() {
  const headsQuery = useCourseHeads();
  const instructorsQuery = useAdminUsers({ page: 0, role: "INSTRUCTOR", size: 100, status: "ACTIVE" });
  const assignMutation = useAssignCourseHead();
  const heads = headsQuery.data?.data ?? [];
  const instructors = instructorsQuery.data?.data.content ?? [];

  async function handleChange(courseCode: string, value: string) {
    const accountId = value ? Number(value) : null;
    try {
      const response = await assignMutation.mutateAsync({ courseCode, accountId });
      const head = response.data;
      toast.success(head.instructorId === null
        ? `${courseCode} has no head of subject now.`
        : `${head.instructorName ?? head.instructorCode} is now the head of ${courseCode}.`);
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the head of subject."));
    }
  }

  return (
    <Card>
      <CardHeader
        description="The head of subject follows the grading of every group of their course and exports all of its grades. It applies to every term."
        title="Heads of subject"
      />
      <CardContent>
        {headsQuery.isLoading || instructorsQuery.isLoading ? (
          <LoadingState title="Loading heads of subject" />
        ) : headsQuery.isError ? (
          <EmptyState description={errorMessage(headsQuery.error, "Unable to load heads of subject.")} title="Unable to load" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {heads.map((head) => {
              const listed = instructors.some((instructor) => instructor.id === head.accountId);
              return (
                <div className="grid gap-2 rounded-xl border border-border bg-background p-4" key={head.courseCode}>
                  <strong className="flex items-center gap-2 text-sm text-foreground">
                    <Crown className="text-brand-primary" size={16} />
                    {head.courseCode}
                  </strong>
                  <Select
                    aria-label={`Head of subject for ${head.courseCode}`}
                    disabled={assignMutation.isPending}
                    onChange={(event) => void handleChange(head.courseCode, event.target.value)}
                    value={head.accountId === null ? "" : String(head.accountId)}
                  >
                    <option value="">— None —</option>
                    {head.accountId !== null && !listed && (
                      <option value={String(head.accountId)}>
                        {head.instructorName ?? head.instructorCode} ({head.instructorCode})
                      </option>
                    )}
                    {instructors.map((instructor) => (
                      <option key={instructor.id} value={String(instructor.id)}>
                        {instructor.fullName ?? instructor.email}
                        {instructor.code ? ` (${instructor.code})` : ""}
                      </option>
                    ))}
                  </Select>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
