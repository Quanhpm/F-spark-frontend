import type { ReactNode } from "react";

import { PRIVACY_CONTACT_EMAIL, PRIVACY_POLICY_UPDATED } from "../constants";
import { FactList } from "./fact-list";
import { PrivacyIllustration } from "./illustrations";
import { PageContents } from "./page-contents";
import { PublicPage } from "./public-page";

const externalLinkClassName =
  "font-medium break-words text-brand-primary-hover! underline! underline-offset-4";

const sections = [
  { id: "collect", title: "Data we collect" },
  { id: "google", title: "Google user data" },
  { id: "use", title: "How we use data" },
  { id: "share", title: "Who can see your data" },
  { id: "cookies", title: "Cookies" },
  { id: "retention", title: "How long we keep data" },
  { id: "security", title: "Security" },
  { id: "choices", title: "Your choices" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact" },
] as const;

const highlights = [
  {
    title: "Only for the course",
    text: "Your data is used to run EXE101 and EXE201. There is no advertising and no selling of data.",
  },
  {
    title: "Calendar is optional",
    text: "Mentors decide whether to connect Google Calendar and can disconnect at any time.",
  },
  {
    title: "Only our own events",
    text: "F-Spark works with the calendar events it created. It does not read the others.",
  },
  {
    title: "You can ask",
    text: "Ask to see, correct or delete the personal data F-Spark holds about you.",
  },
];

function Section({ children, id }: Readonly<{ children: ReactNode; id: (typeof sections)[number]["id"] }>) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="scroll-mt-8 text-base leading-relaxed [&_li]:mt-2 [&_p]:mt-4 [&_p]:mb-0 [&_p]:text-foreground/80"
      id={id}
    >
      <h2 className="m-0 text-2xl leading-tight font-bold tracking-[-0.01em]" id={`${id}-title`}>
        {sections.find((section) => section.id === id)?.title}
      </h2>
      {children}
    </section>
  );
}

function Subheading({ children }: Readonly<{ children: ReactNode }>) {
  return <h3 className="mt-9 mb-0 text-lg leading-snug font-bold">{children}</h3>;
}

function ExternalLink({ children, href }: Readonly<{ children: ReactNode; href: string }>) {
  return (
    <a className={externalLinkClassName} href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  );
}

const collected = [
  {
    term: "Account",
    detail:
      "Email address, role, account status and last sign-in time. If you use a password, only a hash of it is stored.",
  },
  {
    term: "Student profile",
    detail:
      "Name, student code, class, major, cohort and, when provided, phone number, date of birth, gender and address.",
  },
  {
    term: "Mentor and instructor profile",
    detail:
      "Name, staff or mentor code, phone number and expertise. For mentors also job title, company, years of experience and LinkedIn link; for instructors also department.",
  },
  {
    term: "Course work",
    detail:
      "Groups, projects, tasks, comments, chat messages, submissions, contribution percentages, attendance, grades, meetings and end-of-term feedback.",
  },
  {
    term: "Technical data",
    detail:
      "Your IP address, used to limit repeated sign-in attempts. If you turn on browser notifications, also the notification address of your browser and its type.",
  },
];

const calendarUse = [
  {
    term: "What we do with it",
    detail:
      "Add an event to your main calendar when a group books a meeting with you, create its Google Meet link, and update or remove that event when the meeting changes or is cancelled. F-Spark only works with the events it created. It does not read your other events.",
  },
  {
    term: "What an event contains",
    detail:
      "The group and project name, the time, the Google Meet link, the booking note, and the email addresses of the group members as guests. Google sends them the invitation.",
  },
  {
    term: "What we store",
    detail:
      "The email address of the connected Google account, an encrypted access token, the ID of each event F-Spark created and its Google Meet link.",
  },
  {
    term: "Who sees it",
    detail:
      "The meeting time and Google Meet link are shown to the group that booked, the mentor and authorised course staff. Your access token is never shown to anyone.",
  },
];

const access = [
  {
    term: "Your group, mentor and instructor",
    detail: "The information they need to work with you, such as your name, email, tasks and meetings.",
  },
  {
    term: "Instructors, heads of subject and administrators",
    detail: "Grades, attendance and course records for the courses they manage.",
  },
  {
    term: "Mentors and instructors who receive feedback",
    detail: "End-of-term feedback, without the student's name.",
  },
  {
    term: "Service providers",
    detail:
      "Only what is needed to run F-Spark: the providers that host it, Google for sign-in and calendar, and your browser's notification service if you turn notifications on.",
  },
];

/** States what the code does. Change it together with the data the app collects, stores or sends. */
export function PrivacyPolicyPage() {
  return (
    <PublicPage
      description="This policy explains what personal data F-Spark collects, why, who can see it and what you can ask for. F-Spark is the project workspace for the EXE101 and EXE201 courses at FPT University."
      highlights={highlights}
      highlightsLabel="In short"
      illustration={<PrivacyIllustration />}
      note={`Last updated ${PRIVACY_POLICY_UPDATED}`}
      title="Privacy Policy"
    >
      <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-16">
        <PageContents sections={sections} />
        <div className="grid max-w-[720px] gap-14 sm:gap-16">
          <Section id="collect">
            <FactList className="mt-5" items={collected} />
            <p>
              Most profile data comes from the university. The rest is what you and your group
              enter while using F-Spark.
            </p>
          </Section>

          <Section id="google">
            <Subheading>Sign in with Google</Subheading>
            <p>
              When you sign in with Google, F-Spark checks the sign-in with Google and uses your
              verified email address to find your account. It does not store your Google name,
              picture or password.
            </p>

            <Subheading>Google Calendar, for mentors who connect it</Subheading>
            <p>
              Connecting is optional. F-Spark asks for permission to view and edit events (
              <code className="text-[0.9em] whitespace-nowrap">calendar.events</code>) and for your
              email address.
            </p>
            <FactList className="mt-5" items={calendarUse} />

            <Subheading>Disconnecting</Subheading>
            <p>
              Mentors can disconnect in F-Spark at any time. F-Spark then asks Google to withdraw
              the access and deletes the stored token and Google email address. Events already
              created stay in your calendar, and the meeting stays in F-Spark as a course record.
              You can also remove access in your{" "}
              <ExternalLink href="https://myaccount.google.com/permissions">
                Google Account
              </ExternalLink>
              .
            </p>

            <Subheading>Limited Use</Subheading>
            <p>
              F-Spark&apos;s use and transfer of information received from Google APIs adheres to
              the{" "}
              <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
                Google API Services User Data Policy
              </ExternalLink>
              , including the Limited Use requirements. We do not sell Google user data, use it for
              advertising, or use it to train artificial intelligence models.
            </p>
          </Section>

          <Section id="use">
            <ul className="mt-4 mb-0 list-disc pl-5 text-foreground/80 marker:text-brand-primary">
              <li>To sign you in and show you the pages for your role.</li>
              <li>To run the course: groups, projects, mentoring, attendance and grading.</li>
              <li>To send notifications about your group, meetings and grades.</li>
              <li>To keep the service secure and restore it after a failure.</li>
            </ul>
            <p>We do not show advertising and do not sell personal data.</p>
          </Section>

          <Section id="share">
            <FactList className="mt-5" items={access} />
            <p>We may also disclose data when the law requires it.</p>
          </Section>

          <Section id="cookies">
            <p>
              F-Spark uses one cookie to keep you signed in. It does not use advertising or
              analytics cookies. Google may set its own cookies when you use its sign-in button.
            </p>
          </Section>

          <Section id="retention">
            <p>
              Account and course records are kept for as long as the university needs them to run
              the courses and keep academic records. A mentor&apos;s Google token and Google email
              address are deleted when the mentor disconnects. Backup copies may keep deleted data
              for a limited time until they are replaced.
            </p>
          </Section>

          <Section id="security">
            <p>
              Connections to F-Spark are encrypted. Passwords are stored as hashes, Google Calendar
              tokens are stored encrypted, and each role can open only the data it is allowed to
              see.
            </p>
          </Section>

          <Section id="choices">
            <p>
              You can ask to see, correct or delete your personal data. Some records, such as
              grades, may have to be kept under university rules. In that case we will tell you.
            </p>
          </Section>

          <Section id="changes">
            <p>
              When this policy changes, the new version is published on this page with a new date.
              If we want to use Google user data in a new way, we will ask for your consent first.
            </p>
          </Section>

          <Section id="contact">
            {PRIVACY_CONTACT_EMAIL ? (
              <p>
                Questions or requests about your data:{" "}
                <a className={externalLinkClassName} href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
                  {PRIVACY_CONTACT_EMAIL}
                </a>
              </p>
            ) : (
              <p>
                Send questions or requests about your data to the F-Spark administrator of your
                course.
              </p>
            )}
          </Section>
        </div>
      </div>
    </PublicPage>
  );
}
