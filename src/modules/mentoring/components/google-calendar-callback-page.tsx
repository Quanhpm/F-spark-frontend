"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { Button, Card, LoadingState } from "@/shared/components";

import {
  getGoogleCalendarRedirectUri,
  useCompleteGoogleCalendarConnect,
} from "../hooks";
import { getErrorMessage } from "./availability-calendar.utils";

const AVAILABILITY_PATH = "/mentor/availability";

/** Google sends the mentor here after the consent screen; the code is handed to the API once. */
export function GoogleCalendarCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const completeMutation = useCompleteGoogleCalendarConnect();
  const started = useRef(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const googleError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const paramsError =
    googleError || !code || !state
      ? googleError === "access_denied"
        ? "Google Calendar was not connected because access was declined."
        : "Google did not return a sign-in code. Try connecting again."
      : null;
  const error = paramsError ?? requestError;

  useEffect(() => {
    if (started.current || paramsError || !code || !state) {
      return;
    }
    started.current = true;

    completeMutation
      .mutateAsync({ code, redirectUri: getGoogleCalendarRedirectUri(), state })
      .then((response) => {
        const email = response.data.googleEmail;
        toast.success(email ? `Google Calendar connected (${email}).` : "Google Calendar connected.");
        router.replace(AVAILABILITY_PATH);
      })
      .catch((reason: unknown) => setRequestError(getErrorMessage(reason)));
  }, [code, completeMutation, paramsError, router, state]);

  if (!error) {
    return <LoadingState title="Connecting Google Calendar..." />;
  }

  return (
    <Card className="mx-auto grid max-w-[520px] gap-3 p-5">
      <strong className="text-base text-foreground">Google Calendar was not connected</strong>
      <p className="m-0 text-sm text-muted">{error}</p>
      <div>
        <Button onClick={() => router.replace(AVAILABILITY_PATH)}>Back to availability</Button>
      </div>
    </Card>
  );
}
