import Link from "next/link";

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

export function AboutPage() {
  return (
    <PublicPage
      description="F-Spark is the project workspace for the EXE101 and EXE201 entrepreneurship courses at FPT University. Student groups, mentors and instructors use it to run a project from the first problem to the final grade."
      title="F-Spark"
    >
      <section className="mt-10">
        <h2 className="m-0 text-xl font-bold">Who uses it</h2>
        <dl className="mt-4 mb-0 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
          {audiences.map(({ text, title }) => (
            <div className="bg-surface p-5" key={title}>
              <dt className="font-bold">{title}</dt>
              <dd className="mt-1.5 ml-0 text-[15px] leading-relaxed text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10 max-w-[68ch]">
        <h2 className="m-0 text-xl font-bold">How F-Spark uses Google</h2>
        <p className="mt-3 mb-0 text-[15px] leading-relaxed">
          <strong>Sign in with Google.</strong> People with an F-Spark account can sign in with
          Google. F-Spark uses the email address to find their account.
        </p>
        <p className="mt-3 mb-0 text-[15px] leading-relaxed">
          <strong>Google Calendar for mentors.</strong> A mentor can choose to connect Google
          Calendar. When a group books a meeting, F-Spark adds it to the mentor&apos;s calendar,
          invites the group and creates the Google Meet link. If the meeting changes or is
          cancelled, the event is updated or removed. Mentors can disconnect at any time.
        </p>
        <p className="mt-3 mb-0 text-[15px] leading-relaxed">
          The{" "}
          <Link className="font-medium text-brand-primary! underline! underline-offset-4" href="/privacy">
            Privacy Policy
          </Link>{" "}
          explains what is stored and who can see it.
        </p>
      </section>

      <section className="mt-10 max-w-[68ch]">
        <h2 className="m-0 text-xl font-bold">Getting an account</h2>
        <p className="mt-3 mb-0 text-[15px] leading-relaxed">
          Accounts are created by the university. There is no public sign-up.
        </p>
      </section>
    </PublicPage>
  );
}
