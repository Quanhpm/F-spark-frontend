import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib";

import {
  completeGoogleCalendarConnect,
  disconnectGoogleCalendar,
  getGoogleCalendarStatus,
  startGoogleCalendarConnect,
} from "../api";
import type { GoogleCalendarCallbackRequest } from "../types";

/** The page Google sends the mentor back to; it must be an authorized redirect URI in Google Cloud. */
export const GOOGLE_CALENDAR_CALLBACK_PATH = "/mentor/google-calendar/callback";

export function getGoogleCalendarRedirectUri() {
  return `${window.location.origin}${GOOGLE_CALENDAR_CALLBACK_PATH}`;
}

export function useGoogleCalendarStatus() {
  return useQuery({
    queryFn: getGoogleCalendarStatus,
    queryKey: queryKeys.mentoring.googleCalendar(),
  });
}

/** Sends the browser to Google's consent screen. */
export function useConnectGoogleCalendar() {
  return useMutation({
    mutationFn: () => startGoogleCalendarConnect(getGoogleCalendarRedirectUri()),
    onSuccess: (response) => {
      window.location.assign(response.data.authorizationUrl);
    },
  });
}

export function useCompleteGoogleCalendarConnect() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GoogleCalendarCallbackRequest) =>
      completeGoogleCalendarConnect(payload),
    onSuccess: (response) => {
      queryClient.setQueryData(queryKeys.mentoring.googleCalendar(), response);
    },
  });
}

export function useDisconnectGoogleCalendar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: disconnectGoogleCalendar,
    onSuccess: (response) => {
      queryClient.setQueryData(queryKeys.mentoring.googleCalendar(), response);
      void queryClient.invalidateQueries({ queryKey: queryKeys.mentoring.all });
    },
  });
}
