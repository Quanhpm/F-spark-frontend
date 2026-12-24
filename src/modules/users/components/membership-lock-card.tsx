"use client";

import { Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { type MembershipLockDto, useMembershipLocks, useSaveMembershipLock } from "@/modules/groups";
import { ActionConfirmDialog, Badge, Button, Card, CardContent, CardHeader } from "@/shared/components";
import { ApiError, formatVietnamDateTime } from "@/shared/lib";

function countGroups(count: number) {
  return `${count} ${count === 1 ? "group" : "groups"}`;
}

/** Locks who is in which group for a whole course of the open term. */
export function MembershipLockCard() {
  const locksQuery = useMembershipLocks();
  const saveMutation = useSaveMembershipLock();
  const [changing, setChanging] = useState<MembershipLockDto | null>(null);
  const locks = locksQuery.data?.data ?? [];

  if (locksQuery.isError) {
    return (
      <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {locksQuery.error instanceof ApiError ? locksQuery.error.message : "Unable to load the membership locks."}
      </p>
    );
  }
  if (locks.length === 0) return null;

  return (
    <Card>
      <CardHeader
        description="While a course is locked, students cannot join, invite, leave, remove members or create a group. They send a request to move instead. Single groups can be left open below."
        title={`Membership lock · ${locks[0].term}`}
      />
      <CardContent className="grid grid-cols-2 gap-3 max-[860px]:grid-cols-1">
        {locks.map((lock) => (
          <section
            aria-label={lock.courseCode}
            className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4"
            key={lock.courseCode}
          >
            <div className="grid min-w-0 gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <strong className="text-sm text-foreground">{lock.courseCode}</strong>
                <Badge size="sm" tone={lock.locked ? "warning" : "success"}>{lock.locked ? "Locked" : "Open"}</Badge>
              </span>
              <span className="text-xs text-muted">
                {countGroups(lock.groups)}
                {lock.locked && lock.exceptions > 0 && ` · ${lock.exceptions} left open`}
              </span>
              {lock.updatedAt && (
                <span className="text-xs break-words text-muted">
                  {lock.locked ? "Locked" : "Unlocked"} {formatVietnamDateTime(lock.updatedAt)}
                  {lock.updatedByEmail && ` by ${lock.updatedByEmail}`}
                </span>
              )}
            </div>
            <Button
              className="max-[480px]:w-full"
              icon={lock.locked ? <LockOpen size={16} /> : <Lock size={16} />}
              onClick={() => setChanging(lock)}
              variant={lock.locked ? "secondary" : "primary"}
            >
              {lock.locked ? "Unlock" : "Lock"} {lock.courseCode}
            </Button>
          </section>
        ))}
      </CardContent>

      {changing && (
        <ActionConfirmDialog
          confirmLabel={changing.locked ? "Unlock groups" : "Lock groups"}
          description={
            changing.locked
              ? `Students of ${countGroups(changing.groups)} can join, invite, leave and remove members again.${changing.exceptions > 0 ? " Groups left open now are locked too if you lock the course again." : ""} Requests already waiting can still be approved.`
              : `Students of ${countGroups(changing.groups)} can no longer join, invite, leave or remove members, and nobody can create a group. You can still remove members and import.`
          }
          onClose={() => setChanging(null)}
          onConfirm={async () => {
            await saveMutation.mutateAsync({
              courseCode: changing.courseCode,
              locked: !changing.locked,
              term: changing.term,
            });
            toast.success(`${changing.courseCode} groups are ${changing.locked ? "unlocked" : "locked"}.`);
          }}
          pendingLabel={changing.locked ? "Unlocking..." : "Locking..."}
          title={`${changing.locked ? "Unlock" : "Lock"} all ${changing.courseCode} groups?`}
          tone={changing.locked ? "default" : "danger"}
        />
      )}
    </Card>
  );
}
