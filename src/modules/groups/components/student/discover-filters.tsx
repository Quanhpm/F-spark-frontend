"use client";

import { Select, TextInput } from "@/shared/components";
import { cn } from "@/shared/lib";

import {
  DISCOVER_COURSE_CODES,
  type DiscoverCourseCode,
  type GroupRecruitmentNeedDto,
  type RecruitmentRoleDto,
} from "../../types";

type DiscoverFilterFieldsProps = {
  courseCode: "" | DiscoverCourseCode;
  /** "bar" sits in one row beside the search box; "sheet" stacks inside the phone filter sheet. */
  layout: "bar" | "sheet";
  neededRole: "" | GroupRecruitmentNeedDto["role"];
  onCourseCodeChange: (value: "" | DiscoverCourseCode) => void;
  onNeededRoleChange: (value: "" | GroupRecruitmentNeedDto["role"]) => void;
  onShowFullGroupsChange: (value: boolean) => void;
  onStudentGpaChange: (value: string) => void;
  roles: RecruitmentRoleDto[];
  rolesLoading: boolean;
  showFullGroups: boolean;
  studentGpa: string;
};

const COURSE_OPTIONS: Array<{ label: string; value: "" | DiscoverCourseCode }> = [
  { label: "All", value: "" },
  ...DISCOVER_COURSE_CODES.map((code) => ({ label: code, value: code })),
];

/** Course, position, GPA and the "show full groups" switch of Discover Groups. */
export function DiscoverFilterFields({
  courseCode,
  layout,
  neededRole,
  onCourseCodeChange,
  onNeededRoleChange,
  onShowFullGroupsChange,
  onStudentGpaChange,
  roles,
  rolesLoading,
  showFullGroups,
  studentGpa,
}: DiscoverFilterFieldsProps) {
  const isSheet = layout === "sheet";

  return (
    <div
      className={cn(
        isSheet ? "grid gap-4" : "flex flex-wrap items-center gap-3",
      )}
    >
      <div className={cn(isSheet && "grid gap-[7px]")}>
        {isSheet && (
          <span className="text-[13px] font-medium text-foreground">Course</span>
        )}
        <div
          aria-label="Course"
          className="inline-flex h-10 items-center gap-0.5 rounded-xl border border-border bg-background p-0.5"
          role="group"
        >
          {COURSE_OPTIONS.map((option) => (
            <button
              aria-pressed={courseCode === option.value}
              className={cn(
                "h-full rounded-[10px] border-0 px-3 font-semibold transition-colors",
                courseCode === option.value
                  ? "bg-surface text-foreground shadow-sm"
                  : "bg-transparent text-muted hover:text-foreground",
                isSheet && "flex-1",
              )}
              key={option.label}
              onClick={() => onCourseCodeChange(option.value)}
              type="button"
            >
              <span className="text-sm">{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      <Select
        aria-label="Recruiting position"
        disabled={rolesLoading}
        fieldClassName={isSheet ? undefined : "w-[210px]"}
        label={isSheet ? "Recruiting position" : undefined}
        onChange={(event) =>
          onNeededRoleChange(
            event.target.value as "" | GroupRecruitmentNeedDto["role"],
          )
        }
        shellClassName="h-10!"
        value={neededRole}
      >
        <option value="">
          {rolesLoading ? "Loading positions..." : "All positions"}
        </option>
        {roles.map((role) => (
          <option key={role.code} value={role.code}>
            {role.displayNameEn || role.displayNameVi || role.code}
          </option>
        ))}
      </Select>

      <TextInput
        aria-label="Your GPA"
        fieldClassName={isSheet ? undefined : "w-[120px]"}
        hint={isSheet ? "Shows groups whose required GPA you meet" : undefined}
        label={isSheet ? "Your GPA" : undefined}
        max={4}
        min={0}
        onChange={(event) => onStudentGpaChange(event.target.value)}
        placeholder="Your GPA"
        shellClassName="h-10!"
        step="0.01"
        type="number"
        value={studentGpa}
      />

      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          checked={showFullGroups}
          className="size-4 accent-[var(--color-brand-primary)]"
          onChange={(event) => onShowFullGroupsChange(event.target.checked)}
          type="checkbox"
        />
        Show full groups
      </label>
    </div>
  );
}
