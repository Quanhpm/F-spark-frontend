import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppShell } from "./app-shell";

const authState = vi.hoisted(() => ({
  hydrated: false,
  session: null as null | {
    expiresAt: number;
    user: { email: string; mustChangePassword: boolean; role: string };
  },
}));

const navigationState = vi.hoisted(() => ({
  pathname: "/admin/users",
}));

const headState = vi.hoisted(() => ({ courses: [] as string[] }));

vi.mock("@/modules/grading/hooks", () => ({
  useHeadedCourses: (enabled: boolean) => ({ data: enabled ? { data: headState.courses } : undefined }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    onClick,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  ),
}));

vi.mock("@/modules/auth", () => ({
  isAuthSessionValid: (session: { expiresAt: number } | null) =>
    Boolean(session && session.expiresAt > Date.now()),
  useAuthHydrated: () => authState.hydrated,
  useAuthStore: (selector: (state: { session: typeof authState.session }) => unknown) =>
    selector({ session: authState.session }),
  useLogout: () => ({ mutateAsync: vi.fn() }),
}));

vi.mock("@/modules/notifications", () => ({
  NotificationBell: () => <span>Notifications</span>,
  NotificationCenterProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock("@/modules/chat/components/chat-center-provider", () => ({
  ChatCenterProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useChatCenter: () => ({ unreadCount: 0 }),
}));

vi.mock("@/shared/realtime", () => ({
  RealtimeProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

describe("AppShell route guard", () => {
  beforeEach(() => {
    authState.hydrated = false;
    authState.session = null;
    navigationState.pathname = "/admin/users";
    headState.courses = [];
  });

  it("keeps protected content hidden while auth is hydrating", () => {
    render(<AppShell role="ADMIN">Protected content</AppShell>);

    expect(screen.getByText("Restoring session")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("renders protected content for a valid matching role", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "admin@fspark.com",
        mustChangePassword: false,
        role: "ADMIN",
      },
    };

    render(<AppShell role="ADMIN">Protected content</AppShell>);

    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Management" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByRole("link", { name: "Meeting evidence" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Notifications" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open profile for admin@fspark.com" }),
    ).toHaveAttribute("href", "/admin/profile");
    expect(screen.getByText("Version 24")).toBeInTheDocument();
  });

  it("keeps only one admin navigation group open", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "admin@fspark.com",
        mustChangePassword: false,
        role: "ADMIN",
      },
    };

    render(<AppShell role="ADMIN">Protected content</AppShell>);

    const management = screen.getByRole("button", { name: "Management" });
    const engagement = screen.getByRole("button", { name: "Engagement" });
    const system = screen.getByRole("button", { name: "System" });

    fireEvent.click(engagement);
    expect(management).toHaveAttribute("aria-expanded", "false");
    expect(engagement).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByRole("link", { name: "Users" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Meeting evidence" })).toHaveAttribute(
      "href",
      "/admin/meeting-evidence",
    );
    expect(screen.getByRole("link", { name: "Mentor activity" })).toHaveAttribute(
      "href",
      "/admin/mentor-activity",
    );

    fireEvent.click(system);
    expect(engagement).toHaveAttribute("aria-expanded", "false");
    expect(system).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByRole("link", { name: "Meeting evidence" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Imports" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Backups" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Project Showcase" })).toBeInTheDocument();
  });

  it("starts with every admin group collapsed on the dashboard", () => {
    navigationState.pathname = "/admin/dashboard";
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "admin@fspark.com",
        mustChangePassword: false,
        role: "ADMIN",
      },
    };

    render(<AppShell role="ADMIN">Dashboard content</AppShell>);

    for (const label of ["Management", "Engagement", "System"]) {
      expect(screen.getByRole("button", { name: label })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
    expect(screen.queryByRole("link", { name: "Users" })).not.toBeInTheDocument();
  });

  it("closes the mobile drawer after selecting an admin link", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "admin@fspark.com",
        mustChangePassword: false,
        role: "ADMIN",
      },
    };

    render(<AppShell role="ADMIN">Protected content</AppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Open workspace navigation" }));

    const drawer = screen.getByRole("dialog", { name: "Mobile workspace navigation" });
    fireEvent.click(within(drawer).getByRole("link", { name: "Users" }));

    expect(
      screen.queryByRole("dialog", { name: "Mobile workspace navigation" }),
    ).not.toBeInTheDocument();
  });

  it("does not render the admin version badge for another role", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "student@fpt.edu.vn",
        mustChangePassword: false,
        role: "STUDENT",
      },
    };

    render(<AppShell role="STUDENT">Student content</AppShell>);

    expect(screen.getByText("Student content")).toBeInTheDocument();
    expect(screen.queryByText("Version 24")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Notifications" })).toHaveAttribute(
      "href",
      "/student/notifications",
    );
  });

  describe("instructor sidebar", () => {
    const sidebar = () => screen.getByRole("navigation", { name: "Workspace navigation" });
    const names = (role: "button" | "link") =>
      within(sidebar()).queryAllByRole(role).map((element) => element.textContent);

    beforeEach(() => {
      authState.hydrated = true;
      authState.session = {
        expiresAt: Date.now() + 60_000,
        user: { email: "lecturer@fpt.edu.vn", mustChangePassword: false, role: "INSTRUCTOR" },
      };
      navigationState.pathname = "/instructor/dashboard";
    });

    it("starts short, with the head of subject group hidden from other lecturers", () => {
      render(<AppShell role="INSTRUCTOR">Instructor content</AppShell>);

      expect(names("link")).toEqual(["Dashboard", "Groups", "Problems", "Feedback"]);
      expect(names("button")).toEqual(["Grading"]);
      expect(within(sidebar()).getByRole("button", { name: "Grading" })).toHaveAttribute("aria-expanded", "false");
    });

    it("opens the group of the current page", () => {
      navigationState.pathname = "/instructor/grading";
      render(<AppShell role="INSTRUCTOR">Instructor content</AppShell>);

      expect(within(sidebar()).getByRole("button", { name: "Grading" })).toHaveAttribute("aria-expanded", "true");
      expect(within(sidebar()).getByRole("link", { name: "Milestones" })).toHaveAttribute("href", "/instructor/milestones");
      expect(within(sidebar()).getByRole("link", { name: "Grade groups" })).toHaveAttribute("href", "/instructor/grading");
      expect(within(sidebar()).getByRole("link", { name: "Grade groups" })).toHaveAttribute("aria-current", "page");
      expect(within(sidebar()).getByRole("link", { name: "FAP classes" })).toHaveAttribute("href", "/instructor/fap-classes");
    });

    it("gives a head of subject their own group and keeps one group open", () => {
      headState.courses = ["EXE101"];
      navigationState.pathname = "/instructor/grading";
      render(<AppShell role="INSTRUCTOR">Instructor content</AppShell>);

      expect(names("button")).toEqual(["Grading", "Head of subject"]);
      fireEvent.click(within(sidebar()).getByRole("button", { name: "Head of subject" }));

      expect(within(sidebar()).getByRole("link", { name: "Course overview" })).toHaveAttribute("href", "/instructor/course-overview");
      expect(within(sidebar()).getByRole("link", { name: "Group assignment" })).toHaveAttribute("href", "/instructor/group-assignment");
      expect(within(sidebar()).queryByRole("link", { name: "Grade groups" })).not.toBeInTheDocument();
    });

    it("opens the profile from the account box and names it in the mobile header", () => {
      navigationState.pathname = "/instructor/profile";
      render(<AppShell role="INSTRUCTOR">Instructor content</AppShell>);

      expect(names("link")).not.toContain("Profile");
      expect(screen.getByRole("link", { name: "Open profile for lecturer@fpt.edu.vn" })).toHaveAttribute("href", "/instructor/profile");
      expect(screen.getByText("Profile")).toBeInTheDocument();
    });
  });

  it("gives staff only room bookings and their profile", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: { email: "staff@fpt.edu.vn", mustChangePassword: false, role: "STAFF" },
    };
    navigationState.pathname = "/staff/rooms";

    render(<AppShell role="STAFF">Staff content</AppShell>);
    const nav = screen.getByRole("navigation", { name: "Workspace navigation" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Room bookings", "Profile"]);
    expect(links[0]).toHaveAttribute("href", "/staff/rooms");
    expect(screen.getByText("Staff content")).toBeInTheDocument();
  });

  it("blocks a valid session from a different role", () => {
    authState.hydrated = true;
    authState.session = {
      expiresAt: Date.now() + 60_000,
      user: {
        email: "student@fpt.edu.vn",
        mustChangePassword: false,
        role: "STUDENT",
      },
    };

    render(<AppShell role="ADMIN">Protected content</AppShell>);

    expect(
      screen.getByText(
        "This workspace is not available for your current account role.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
});
