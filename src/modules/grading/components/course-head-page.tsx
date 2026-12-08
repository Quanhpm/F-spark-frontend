"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useAvailableAcademicTerms } from "@/modules/feedback";
import { Button, Card, CardContent, CardHeader, EmptyState, LoadingState, PageHeader, Select } from "@/shared/components";
import { ApiError } from "@/shared/lib";

import { useArchivedGradeTerms, useExportCourseGrades, useHeadedCourses } from "../hooks";
import { HeadGradingProgressCard } from "./grading-progress-card";

/** The head of subject's view of every group of their course: grading progress and a full export. */
export function CourseHeadPage() {
  const coursesQuery = useHeadedCourses();
  const openTermsQuery = useAvailableAcademicTerms();
  const archivedTermsQuery = useArchivedGradeTerms();
  const exportMutation = useExportCourseGrades();
  const courses = coursesQuery.data?.data ?? [];
  const openTerms = (openTermsQuery.data?.data ?? []).map((item) => item.code);
  const terms = [...new Set([...openTerms, ...(archivedTermsQuery.data?.data ?? [])])];
  const [courseChoice, setCourseChoice] = useState<string | null>(null);
  const [termChoice, setTermChoice] = useState<string | null>(null);
  const courseCode = courseChoice && courses.includes(courseChoice) ? courseChoice : courses[0] ?? "";
  const term = termChoice && terms.includes(termChoice) ? termChoice : terms[0] ?? "";

  async function handleExport() {
    try {
      await exportMutation.mutateAsync({ courseCode, term });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to export the grades.");
    }
  }

  if (coursesQuery.isLoading || openTermsQuery.isLoading || archivedTermsQuery.isLoading) {
    return <LoadingState title="Loading your courses" />;
  }
  if (courses.length === 0) {
    return (
      <EmptyState
        description="Only the head of subject of a course can see this page. Ask the administrator if you should be one."
        title="You are not the head of a subject"
      />
    );
  }

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        description="Follow the grading of every group of your course, whoever grades them, and export all of its grades."
        eyebrow="Head of subject"
        title="Course overview"
      />

      <Card>
        <CardHeader
          actions={
            <Button
              disabled={!term || !courseCode || exportMutation.isPending}
              icon={<Download size={15} />}
              onClick={() => void handleExport()}
              size="sm"
            >
              {exportMutation.isPending ? "Exporting..." : `Export all ${courseCode} groups`}
            </Button>
          }
          description="One Excel file with every student of every group: grading instructor, each milestone, Constructivism and final score."
          title="Grades"
        />
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {courses.length > 1 && (
              <Select
                fieldClassName="w-48"
                id="head-course"
                label="Course"
                onChange={(event) => setCourseChoice(event.target.value)}
                value={courseCode}
              >
                {courses.map((course) => (
                  <option key={course} value={course}>{course}</option>
                ))}
              </Select>
            )}
            <Select
              fieldClassName="w-48"
              id="head-term"
              label="Term"
              onChange={(event) => setTermChoice(event.target.value)}
              value={term}
            >
              {terms.length === 0 && <option value="">No terms</option>}
              {terms.map((item) => (
                <option key={item} value={item}>
                  {item}{openTerms.includes(item) ? " (open)" : ""}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {term && courseCode && <HeadGradingProgressCard courseCode={courseCode} key={`${term}-${courseCode}`} term={term} />}
    </div>
  );
}
