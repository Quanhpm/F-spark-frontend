import Link from "next/link";
import type { ReactNode } from "react";

import { FactList } from "./fact-list";
import { JourneyIllustration } from "./illustrations";
import { PublicPage } from "./public-page";

const audiences = [
  {
    title: "Students",
    text: "Form a group, choose a problem, plan the work on a task board, submit checkpoints and book meetings with a mentor.",
  },
  {
    title: "Mentors",
    text: "Publish free time slots, meet the groups that book them, and confirm attendance afterwards.",
  },
  {
    title: "Instructors",
    text: "Follow the groups they are responsible for, grade each checkpoint and read anonymous feedback after the term.",
  },
  {
    title: "Administrators",
    text: "Set up terms, courses, accounts and meeting rooms, and export results.",
  },
];

const googleUses = [
  {
    term: "Sign in",
    detail:
      "People with an F-Spark account can sign in with Google. F-Spark uses the email address to find their account.",
  },
  {
    term: "Mentor calendar",
    detail:
      "A mentor can choose to connect Google Calendar. When a group books a meeting, F-Spark adds it to the mentor's calendar, invites the group and creates the Google Meet link. If the meeting changes or is cancelled, the event is updated or removed.",
  },
  {
    term: "Disconnecting",
    detail: "Mentors can disconnect their calendar at any time.",
  },
];

function Block({ children, title }: Readonly<{ children: ReactNode; title: string }>) {
  return (
    <section className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-16">
      <h2 className="m-0 text-2xl leading-tight font-bold tracking-[-0.01em]">{title}</h2>
      <div className="max-w-[720px] text-base">{children}</div>
    </section>
  );
}

export function AboutPage() {
  return (
    <PublicPage
      description="F-Spark is the project workspace for the EXE101 and EXE201 entrepreneurship courses at FPT University. Student groups, mentors and instructors use it to run a project from the first problem to the final grade."
      highlights={audiences}
      highlightsLabel="Who uses F-Spark"
      illustration={<JourneyIllustration />}
      title="F-Spark"
    >
      <div className="grid gap-14 sm:gap-20">
        <Block title="How F-Spark uses Google">
          <FactList items={googleUses} />
          <p className="mt-5 mb-0 leading-relaxed">
            The{" "}
            <Link
              className="font-medium text-brand-primary-hover! underline! underline-offset-4"
              href="/privacy"
            >
              Privacy Policy
            </Link>{" "}
            explains what is stored and who can see it.
          </p>
        </Block>
        <Block title="Getting an account">
          <p className="m-0 leading-relaxed text-foreground/80">
            Accounts are created by the university. There is no public sign-up.
          </p>
        </Block>
      </div>
    </PublicPage>
  );
}
