"use client";

import { Save, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
} from "@/shared/components";
import { ApiError, cn, stackedTable } from "@/shared/lib";

import { useSaveGroupQuotas } from "../hooks";
import type { CourseGroupQuotasDto, InstructorGroupLoad } from "../types";

const inputClassName =
  "h-10 w-24 rounded-lg border border-border bg-surface px-3 text-right text-base text-foreground outline-none focus:border-brand-secondary aria-[invalid=true]:border-red-400 min-[761px]:text-sm";
const headCellClassName = "py-2 pr-3 font-medium";

function parseQuota(value: string) {
  return /^\d{1,4}$/.test(value.trim()) && Number(value) <= 1000 ? Number(value) : null;
}

/** Instructors who teach, supervise, are registered or have a quota in the course; the rest are listed on request. */
function isInvolved(load: InstructorGroupLoad) {
  return load.fapClasses.length > 0 || load.currentGroups > 0 || load.registeredGroups > 0 || (load.maxGroups ?? 0) > 0;
}

/** A number of groups that lists them when clicked. */
function GroupCount({ count, label, onClick }: { count: number; label: string; onClick: () => void }) {
  if (count === 0) return <span className="text-muted">0</span>;
  return (
    <button
      aria-label={label}
      className="border-0 bg-transparent p-0 font-semibold text-brand-primary underline-offset-2 hover:underline"
      onClick={onClick}
      type="button"
    >
      {count}
    </button>
  );
}

/** The head of subject's quota of groups per instructor, with the number the course's formula suggests. */
export function GroupQuotaCard({
  onShowGroups,
  onShowRegistrations,
  quotas,
}: {
  onShowGroups: (instructor: InstructorGroupLoad) => void;
  onShowRegistrations: (instructor: InstructorGroupLoad) => void;
  quotas: CourseGroupQuotasDto;
}) {
  const saveMutation = useSaveGroupQuotas();
  // Only the edited quotas; the others follow what is saved.
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [showAll, setShowAll] = useState(false);
  const [removing, setRemoving] = useState(false);

  const { courseCode, instructors, term } = quotas;
  const saved = (load: InstructorGroupLoad) => (load.maxGroups === null ? "" : String(load.maxGroups));
  const value = (load: InstructorGroupLoad) => drafts[load.instructorId] ?? saved(load);
  const edited = (load: InstructorGroupLoad) => load.instructorId in drafts;
  const visible = instructors.filter((load) => showAll || isInvolved(load) || edited(load));
  const hiddenCount = instructors.length - visible.length;
  const invalid = instructors.some((load) => value(load).trim() !== "" && parseQuota(value(load)) === null);
  const changed = instructors.some((load) => value(load).trim() !== saved(load));
  const rows = instructors.flatMap((load) => {
    const maxGroups = parseQuota(value(load));
    return maxGroups === null ? [] : [{ instructorId: load.instructorId, maxGroups }];
  });
  const totalQuota = rows.reduce((sum, row) => sum + row.maxGroups, 0);
  // Someone without a quota can take any number of groups, so then there is always room.
  const everyoneLimited = instructors.every((load) => !load.active || parseQuota(value(load)) !== null);

  function applySuggestions() {
    setDrafts(Object.fromEntries(
      instructors
        .filter((load) => load.suggestedGroups !== null)
        .map((load) => [load.instructorId, String(load.suggestedGroups)]),
    ));
  }

  async function handleSave() {
    try {
      await saveMutation.mutateAsync({ courseCode, quotas: rows, term });
      setDrafts({});
      toast.success(`Group quotas of ${courseCode} saved.`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to save the quotas.");
    }
  }

  return (
    <Card>
      <CardHeader
        actions={
          <>
            <Button
              disabled={quotas.totalClasses === 0}
              icon={<Sparkles size={15} />}
              onClick={applySuggestions}
              size="sm"
              variant="secondary"
            >
              Use suggested quotas
            </Button>
            <Button
              disabled={!changed || invalid || saveMutation.isPending}
              icon={<Save size={15} />}
              onClick={() => void handleSave()}
              size="sm"
            >
              {saveMutation.isPending ? "Saving..." : "Save quotas"}
            </Button>
          </>
        }
        description="The most groups each instructor may claim. Suggested = groups in the course × the instructor's FAP classes ÷ all FAP classes, rounded up."
        title="Groups per instructor"
      />
      <CardContent className="grid gap-4">
        <p className="m-0 text-sm text-muted">
          {quotas.totalGroups} groups · {quotas.totalClasses} FAP classes · {quotas.unassignedGroups} groups without an instructor
          {rows.length > 0 && ` · quotas add up to ${totalQuota}`}
        </p>
        {rows.length > 0 && everyoneLimited && totalQuota < quotas.totalGroups && (
          <p className="m-0 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            These quotas leave {quotas.totalGroups - totalQuota} of the {quotas.totalGroups} groups without room.
          </p>
        )}
        {quotas.totalClasses === 0 && (
          <p className="m-0 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            No FAP class is stored for {courseCode} in {term}, so no quota can be suggested. Ask the administrator to
            import the student accounts with the GroupName and Lecturer columns filled in, or type the quotas yourself.
          </p>
        )}
        {quotas.unmatchedClasses.length > 0 && (
          <p className="m-0 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm break-words text-yellow-800">
            No instructor matches the lecturer of {quotas.unmatchedClasses.join(", ")}, so nobody&apos;s suggested quota
            covers {quotas.unmatchedClasses.length === 1 ? "this class" : "these classes"}.
          </p>
        )}

        <table className={stackedTable.table}>
          <thead className={stackedTable.head}>
            <tr className="border-b border-border text-left text-xs text-muted">
              <th className={headCellClassName}>Instructor</th>
              <th className={headCellClassName}>FAP classes</th>
              <th className={headCellClassName}>Groups now</th>
              <th className={headCellClassName}>Registered by</th>
              <th className={headCellClassName}>Suggested</th>
              <th className={headCellClassName}>Quota</th>
            </tr>
          </thead>
          <tbody className={stackedTable.body}>
            {visible.map((load) => {
              const name = load.instructorCode ?? load.fullName ?? `#${load.instructorId}`;
              const over = load.maxGroups !== null && load.currentGroups > load.maxGroups;
              return (
                <tr className={cn("border-b border-border last:border-0", stackedTable.row)} key={load.instructorId}>
                  <td className={cn("py-2 pr-3", stackedTable.titleCell)}>
                    <span className="flex flex-wrap items-center gap-2 font-medium text-foreground">
                      {name}
                      {over && <Badge size="sm" tone="danger">{load.currentGroups - load.maxGroups!} over quota</Badge>}
                      {!load.active && <Badge size="sm">Inactive</Badge>}
                    </span>
                    <span className="block text-xs text-muted">{load.fullName}</span>
                  </td>
                  <td className={cn("py-2 pr-3 text-muted", stackedTable.cell)} data-label="FAP classes">
                    <span className="min-w-0 break-words">
                      {load.fapClasses.length === 0 ? "—" : `${load.fapClasses.length} (${load.fapClasses.join(", ")})`}
                    </span>
                  </td>
                  <td className={cn("py-2 pr-3", stackedTable.cell)} data-label="Groups now">
                    <GroupCount
                      count={load.currentGroups}
                      label={`Show the ${load.currentGroups} groups of ${name}`}
                      onClick={() => onShowGroups(load)}
                    />
                  </td>
                  <td className={cn("py-2 pr-3", stackedTable.cell)} data-label="Registered by">
                    <GroupCount
                      count={load.registeredGroups}
                      label={`Show the ${load.registeredGroups} groups that registered ${name}`}
                      onClick={() => onShowRegistrations(load)}
                    />
                  </td>
                  <td className={cn("py-2 pr-3 text-muted", stackedTable.cell)} data-label="Suggested">
                    {load.suggestedGroups ?? "—"}
                  </td>
                  <td className={cn("py-2 pr-3", stackedTable.cell)} data-label="Quota">
                    <input
                      aria-invalid={value(load).trim() !== "" && parseQuota(value(load)) === null}
                      aria-label={`Quota of ${name}`}
                      className={inputClassName}
                      inputMode="numeric"
                      onChange={(event) => {
                        const next = event.target.value;
                        setDrafts((current) => ({ ...current, [load.instructorId]: next }));
                      }}
                      placeholder="No limit"
                      value={value(load)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 min-w-0 text-xs text-muted">
            Leave a quota empty for no limit. An instructor at their quota cannot claim more groups, but you can still
            assign beyond it.
          </p>
          <div className="flex flex-wrap gap-2">
            {(hiddenCount > 0 || showAll) && (
              <Button onClick={() => setShowAll((current) => !current)} size="sm" variant="ghost">
                {showAll ? "Hide instructors without classes" : `Show other instructors (${hiddenCount})`}
              </Button>
            )}
            {quotas.limited && (
              <Button onClick={() => setRemoving(true)} size="sm" variant="ghost">Remove all quotas</Button>
            )}
          </div>
        </div>
      </CardContent>

      {removing && (
        <ActionConfirmDialog
          confirmLabel="Remove quotas"
          description={`Instructors will be able to claim any number of ${courseCode} groups in ${term}. Groups already assigned stay as they are.`}
          onClose={() => setRemoving(false)}
          onConfirm={async () => {
            await saveMutation.mutateAsync({ courseCode, quotas: [], term });
            setDrafts({});
            toast.success(`Group quotas of ${courseCode} removed.`);
          }}
          title="Remove all quotas?"
        />
      )}
    </Card>
  );
}
