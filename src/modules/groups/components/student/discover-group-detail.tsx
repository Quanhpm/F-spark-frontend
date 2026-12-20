"use client";

import { MousePointerClick } from "lucide-react";

import { EmptyState, LoadingState } from "@/shared/components";

import { useGroup } from "../../hooks";
import type { GroupJoinRequestDto, GroupSummaryDto } from "../../types";
import {
  GroupDetailBody,
  GroupStatusBadge,
  JoinRequestPanel,
  getGroupAvailability,
  groupSubtitle,
} from "./discover-group-shared";

type DiscoverGroupDetailProps = {
  groupId: number | null;
  onCancelRequest?: (request: GroupJoinRequestDto) => Promise<unknown>;
  onRequestJoin?: (group: GroupSummaryDto, message?: string) => Promise<unknown>;
  pendingRequest?: GroupJoinRequestDto | null;
};

function GroupDetailContent({
  groupId,
  onCancelRequest,
  onRequestJoin,
  pendingRequest,
}: DiscoverGroupDetailProps & { groupId: number }) {
  const groupQuery = useGroup(groupId);
  const group = groupQuery.data?.data;

  if (groupQuery.isLoading) {
    return <LoadingState className="min-h-48" title="Loading group details" />;
  }

  if (!group) {
    return (
      <p className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        Group could not be loaded.
      </p>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-gutter:stable]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="m-0 break-words text-xl leading-tight font-bold text-foreground">
              {group.name}
            </h2>
            <p className="m-0 mt-1 text-sm text-muted">{groupSubtitle(group)}</p>
          </div>
          <GroupStatusBadge
            availability={getGroupAvailability({
              isLock: group.isLock,
              memberCount: group.members.length,
            })}
            requested={Boolean(pendingRequest)}
          />
        </div>
        <GroupDetailBody group={group} />
      </div>
      {onRequestJoin && (
        <div className="shrink-0 border-t border-border bg-surface p-4">
          <JoinRequestPanel
            group={group}
            onCancelRequest={onCancelRequest}
            onRequestJoin={onRequestJoin}
            pendingRequest={pendingRequest}
          />
        </div>
      )}
    </div>
  );
}

/** The right-hand panel of Discover Groups on wide screens. */
export function DiscoverGroupDetail({
  groupId,
  onCancelRequest,
  onRequestJoin,
  pendingRequest,
}: DiscoverGroupDetailProps) {
  if (groupId === null) {
    return (
      <div className="grid h-full min-h-[320px] place-items-center p-6">
        <EmptyState
          className="border-0 bg-transparent shadow-none"
          description="Pick a group from the list to see its details and send a join request."
          icon={<MousePointerClick size={22} />}
          title="Select a group"
        />
      </div>
    );
  }

  return (
    <GroupDetailContent
      groupId={groupId}
      key={groupId}
      onCancelRequest={onCancelRequest}
      onRequestJoin={onRequestJoin}
      pendingRequest={pendingRequest}
    />
  );
}
