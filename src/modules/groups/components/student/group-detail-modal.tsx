"use client";

import { LoadingState, ResponsiveDialog } from "@/shared/components";

import { useGroup } from "../../hooks";
import type { GroupJoinRequestDto, GroupSummaryDto } from "../../types";
import {
  GroupDetailBody,
  GroupStatusBadge,
  JoinRequestPanel,
  getGroupAvailability,
  groupSubtitle,
} from "./discover-group-shared";

type GroupDetailModalProps = {
  groupId: number;
  onCancelRequest?: (request: GroupJoinRequestDto) => Promise<unknown>;
  onClose: () => void;
  onRequestJoin?: (group: GroupSummaryDto, message?: string) => Promise<unknown>;
  pendingRequest?: GroupJoinRequestDto | null;
};

/** Group details on narrow screens; the join action stays pinned to the bottom. */
export function GroupDetailModal({
  groupId,
  onCancelRequest,
  onClose,
  onRequestJoin,
  pendingRequest,
}: GroupDetailModalProps) {
  const groupQuery = useGroup(groupId);
  const group = groupQuery.data?.data;

  return (
    <ResponsiveDialog
      className="min-[761px]:max-w-[720px]"
      closeLabel="Close group details"
      description={
        group ? (
          <span className="flex flex-wrap items-center gap-2">
            {groupSubtitle(group)}
            <GroupStatusBadge
              availability={getGroupAvailability({
                isLock: group.isLock,
                memberCount: group.members.length,
              })}
              requested={Boolean(pendingRequest)}
            />
          </span>
        ) : undefined
      }
      footer={
        group && onRequestJoin ? (
          <JoinRequestPanel
            group={group}
            key={group.id}
            onCancelRequest={onCancelRequest}
            onRequestJoin={onRequestJoin}
            pendingRequest={pendingRequest}
          />
        ) : undefined
      }
      footerClassName="[&>button]:w-auto"
      mobileMode="fullscreen"
      onClose={onClose}
      title={group?.name ?? "Group details"}
    >
      {groupQuery.isLoading ? (
        <LoadingState className="min-h-48" title="Loading group" />
      ) : !group ? (
        <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Group could not be loaded.
        </p>
      ) : (
        <GroupDetailBody group={group} />
      )}
    </ResponsiveDialog>
  );
}
