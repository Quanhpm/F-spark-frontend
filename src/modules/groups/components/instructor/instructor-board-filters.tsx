"use client";

import { Select } from "@/shared/components";
import { cn } from "@/shared/lib";

import type {
  InstructorCourseGroupCountDto,
  InstructorGroupAssignmentFilter,
  InstructorGroupBoardSummaryDto,
} from "../../types/instructor-groups.types";

type SegmentOption<T extends string> = { label: string; value: T };

function Segmented<T extends string>({
  label,
  onChange,
  options,
  stretch,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: Array<SegmentOption<T>>;
  stretch: boolean;
  value: T;
}) {
  return (
    <div
      aria-label={label}
      className={cn(
        "min-h-10 items-center gap-0.5 rounded-xl border border-border bg-background p-0.5",
        !stretch
          ? "inline-flex flex-wrap"
          : options.length > 3
            ? "grid w-full grid-cols-2"
            : "flex w-full",
      )}
      role="group"
    >
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={cn(
            "min-h-9 rounded-[10px] border-0 px-3 font-semibold whitespace-nowrap transition-colors",
            value === option.value
              ? "bg-surface text-foreground shadow-sm"
              : "bg-transparent text-muted hover:text-foreground",
            stretch && "flex-1",
          )}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          <span className="text-sm">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

type InstructorBoardFiltersProps = {
  assignment: InstructorGroupAssignmentFilter;
  courseCode: string;
  courses: InstructorCourseGroupCountDto[];
  /** "bar" sits in one row beside the search box; "sheet" stacks inside the phone filter sheet. */
  layout: "bar" | "sheet";
  onAssignmentChange: (value: InstructorGroupAssignmentFilter) => void;
  onCourseCodeChange: (value: string) => void;
  onTermChange: (value: string) => void;
  summary: InstructorGroupBoardSummaryDto | null;
  term: string;
  terms: Array<{ code: string; id: number }>;
  termsLoading: boolean;
};

function withCount(label: string, count: number | undefined) {
  return typeof count === "number" ? `${label} (${count})` : label;
}

/** Term, course and assignment filters of the instructor group board. */
export function InstructorBoardFilters({
  assignment,
  courseCode,
  courses,
  layout,
  onAssignmentChange,
  onCourseCodeChange,
  onTermChange,
  summary,
  term,
  terms,
  termsLoading,
}: InstructorBoardFiltersProps) {
  const isSheet = layout === "sheet";
  const courseOptions: Array<SegmentOption<string>> = [
    { label: "All", value: "" },
    ...courses.map((course) => ({
      label: withCount(course.courseCode, course.totalGroups),
      value: course.courseCode,
    })),
  ];
  if (courseCode && !courses.some((course) => course.courseCode === courseCode)) {
    courseOptions.push({ label: courseCode, value: courseCode });
  }
  const assignmentOptions: Array<SegmentOption<InstructorGroupAssignmentFilter>> = [
    { label: withCount("Available", summary?.availableGroups), value: "AVAILABLE" },
    { label: withCount("My groups", summary?.myGroups), value: "MINE" },
    { label: withCount("Other", summary?.otherGroups), value: "OTHER" },
    { label: withCount("Registered me", summary?.registeredGroups), value: "REGISTERED_ME" },
    { label: withCount("All groups", summary?.totalGroups), value: "ALL" },
  ];

  const sheetLabel = (text: string) =>
    isSheet ? (
      <span className="text-[13px] font-medium text-foreground">{text}</span>
    ) : null;

  return (
    <div className={cn(isSheet ? "grid gap-4" : "flex flex-wrap items-center gap-3")}>
      <Select
        aria-label="Open term"
        disabled={termsLoading || terms.length === 0}
        fieldClassName={isSheet ? undefined : "w-[130px]"}
        label={isSheet ? "Open term" : undefined}
        onChange={(event) => onTermChange(event.target.value)}
        shellClassName="h-10!"
        value={term}
      >
        {terms.length === 0 && <option value="">No open terms</option>}
        {terms.map((item) => (
          <option key={item.id} value={item.code}>
            {item.code}
          </option>
        ))}
      </Select>

      <div className={cn(isSheet && "grid gap-[7px]")}>
        {sheetLabel("Course")}
        <Segmented
          label="Course"
          onChange={onCourseCodeChange}
          options={courseOptions}
          stretch={isSheet}
          value={courseCode}
        />
      </div>

      <div className={cn(isSheet && "grid gap-[7px]")}>
        {sheetLabel("Assignment")}
        <Segmented
          label="Assignment"
          onChange={onAssignmentChange}
          options={assignmentOptions}
          stretch={isSheet}
          value={assignment}
        />
      </div>
    </div>
  );
}
