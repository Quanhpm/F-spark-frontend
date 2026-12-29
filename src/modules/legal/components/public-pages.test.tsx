import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AboutPage } from "./about-page";
import { PrivacyPolicyPage } from "./privacy-policy-page";

describe("public pages", () => {
  it("describes the app and links to the privacy policy", () => {
    render(<AboutPage />);

    expect(screen.getByRole("heading", { level: 1, name: "F-Spark" })).toBeInTheDocument();
    const main = within(screen.getByRole("main"));
    expect(main.getByText(/adds it to the mentor's calendar/)).toBeInTheDocument();
    expect(main.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("states how Google user data is used, stored, shared and removed", () => {
    render(<PrivacyPolicyPage />);

    const google = within(screen.getByRole("region", { name: "Google user data" }));
    expect(google.getByText("calendar.events")).toBeInTheDocument();
    for (const label of ["What we do with it", "What we store", "Who sees it"]) {
      expect(google.getByText(label)).toBeInTheDocument();
    }
    expect(google.getByRole("heading", { name: "Disconnecting" })).toBeInTheDocument();
    expect(google.getByText(/including the Limited Use requirements/)).toBeInTheDocument();
    expect(
      google.getByRole("link", { name: "Google API Services User Data Policy" }),
    ).toHaveAttribute("href", "https://developers.google.com/terms/api-services-user-data-policy");
  });

  it("links every section from the contents list", () => {
    const { container } = render(<PrivacyPolicyPage />);

    const contents = within(screen.getByRole("navigation", { name: "On this page" }));
    const links = contents.getAllByRole("link");
    expect(links).toHaveLength(10);
    for (const link of links) {
      const section = container.querySelector(link.getAttribute("href") ?? "");
      expect(within(section as HTMLElement).getByRole("heading", { level: 2 })).toHaveTextContent(
        link.textContent ?? "",
      );
    }
  });
});
