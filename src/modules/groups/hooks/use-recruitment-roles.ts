import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib";

import { listRecruitmentRoles } from "../api";

export function useRecruitmentRoles() {
  return useQuery({
    queryFn: listRecruitmentRoles,
    queryKey: queryKeys.groups.recruitmentRoles(),
  });
}
