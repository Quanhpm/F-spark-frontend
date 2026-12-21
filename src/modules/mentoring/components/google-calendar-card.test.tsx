import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GoogleCalendarStatusDto } from "../types";
import { GoogleCalendarCard } from "./google-calendar-card";

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  disconnect: vi.fn(),
  status: null as GoogleCalendarStatusDto | null,
}));

vi.mock("../hooks", () => ({
  useConnectGoogleCalendar: () => ({ isError: false, isPending: false, mutate: mocks.connect }),
  useDisconnectGoogleCalendar: () => ({ mutateAsync: mocks.disconnect }),
  useGoogleCalendarStatus: () => ({ data: mocks.status ? { data: mocks.status } : undefined }),
}));

function status(overrides: Partial<GoogleCalendarStatusDto> = {}): GoogleCalendarStatusDto {
  return {
    connected: false,
    connectedAt: null,
    enabled: true,
    googleEmail: null,
    lastError: null,
    lastErrorAt: null,
    ...overrides,
  };
}

describe("GoogleCalendarCard", () => {
  beforeEach(() => {
    mocks.connect.mockReset();
    mocks.disconnect.mockReset();
    mocks.disconnect.mockResolvedValue({});
  });

  it("stays hidden while the server has Google Calendar turned off", () => {
    mocks.status = status({ enabled: false });
    const { container } = render(<GoogleCalendarCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it("offers to connect when no calendar is connected", () => {
    mocks.status = status();
    render(<GoogleCalendarCard />);

    fireEvent.click(screen.getByRole("button", { name: "Connect Google Calendar" }));

    expect(mocks.connect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Disconnect" })).not.toBeInTheDocument();
  });

  it("shows the connected account and disconnects after confirming", async () => {
    mocks.status = status({ connected: true, googleEmail: "mentor@gmail.com" });
    render(<GoogleCalendarCard />);

    expect(screen.getByText(/mentor@gmail\.com/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    const buttons = await screen.findAllByRole("button", { name: "Disconnect" });
    fireEvent.click(buttons[buttons.length - 1]);

    await vi.waitFor(() => expect(mocks.disconnect).toHaveBeenCalledTimes(1));
  });

  it("asks to reconnect when Google access broke", () => {
    mocks.status = status({
      connected: true,
      googleEmail: "mentor@gmail.com",
      lastError: "Google access was revoked or expired; reconnect Google Calendar",
    });
    render(<GoogleCalendarCard />);

    expect(screen.getByText(/access was revoked/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));
    expect(mocks.connect).toHaveBeenCalledTimes(1);
  });
});
