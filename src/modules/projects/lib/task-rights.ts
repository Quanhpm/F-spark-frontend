type Person = { email: string };

type TaskGroup = {
  leader?: Person | null;
  members: (Person & { role: string })[];
};

export type TaskRights = {
  /** Create, edit, assign, archive and reorder tasks. */
  canManage: boolean;
  isLeader: boolean;
  /** Move the task to another status and work through its checklist. */
  canUpdate: (task: { assignees: Person[] }) => boolean;
};

/** Mirrors the API: the leader manages tasks, assignees only update their own. */
export function getTaskRights(
  group: TaskGroup | undefined,
  email: string | undefined,
  readOnly: boolean,
): TaskRights {
  const me = email?.toLowerCase();
  const isMe = (person: Person | null | undefined) =>
    Boolean(me) && person?.email?.toLowerCase() === me;
  const isLeader =
    isMe(group?.leader) ||
    Boolean(
      group?.members.some((member) => member.role === "LEADER" && isMe(member)),
    );

  return {
    canManage: isLeader && !readOnly,
    canUpdate: (task) => !readOnly && (isLeader || task.assignees.some(isMe)),
    isLeader,
  };
}
