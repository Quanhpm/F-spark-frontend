import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib";

import { GoogleCalendarCallbackPage } from "./google-calendar-callback-page";

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  query: "",
  replace: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(mocks.query),
}));

vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));

vi.mock("../hooks", () => ({
  getGoogleCalendarRedirectUri: () => "http://localhost:3000/mentor/google-calendar/callback",
  useCompleteGoogleCalendarConnect: () => ({ mutateAsync: mocks.mutateAsync }),
}));

describe("GoogleCalendarCallbackPage", () => {
  beforeEach(() => {
    mocks.mutateAsync.mockReset();
    mocks.replace.mockReset();
    mocks.toastSuccess.mockReset();
  });

  it("hands the code to the API once and returns to availability", async () => {
    mocks.query = "code=abc&state=signed-state&scope=calendar";
    mocks.mutateAsync.mockResolvedValue({ data: { googleEmail: "mentor@gmail.com" } });

    render(<GoogleCalendarCallbackPage />);

    await vi.waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/mentor/availability"));
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(1);
    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      code: "abc",
      redirectUri: "http://localhost:3000/mentor/google-calendar/callback",
      state: "signed-state",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Google Calendar connected (mentor@gmail.com).");
  });

  it("explains a declined consent without calling the API", () => {
    mocks.query = "error=access_denied&state=signed-state";

    render(<GoogleCalendarCallbackPage />);

    expect(screen.getByText(/access was declined/)).toBeInTheDocument();
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it("shows the API error when the connection is refused", async () => {
    mocks.query = "code=abc&state=signed-state";
    mocks.mutateAsync.mockRejectedValue(
      new ApiError("Calendar access was not granted; tick the calendar permission when connecting", 400),
    );

    render(<GoogleCalendarCallbackPage />);

    expect(await screen.findByText(/Calendar access was not granted/)).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
