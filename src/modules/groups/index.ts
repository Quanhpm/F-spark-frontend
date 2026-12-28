export * from "./api";
export * from "./components";
export * from "./hooks";
export * from "./stores";
export type * from "./types";
export { MAX_GROUP_MEMBERS } from "./types";
export {
  getGroupMentors,
  isMeetingOwnedByCurrentMentor,
} from "./utils/group-mentors";
export type * from "./types/instructor-groups.types";
export type * from "./types/instructor-registration.types";
export type * from "./types/membership.types";

export const GROUPS_MODULE = {
  key: "groups",
  label: "Group Management",
} as const;
