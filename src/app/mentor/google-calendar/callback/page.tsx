import { Suspense } from "react";

import { GoogleCalendarCallbackPage } from "@/modules/mentoring";

export default function MentorGoogleCalendarCallbackRoute() {
  return (
    <Suspense>
      <GoogleCalendarCallbackPage />
    </Suspense>
  );
}
