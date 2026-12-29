import type { ReactNode } from "react";

import { PRIVACY_CONTACT_EMAIL, PRIVACY_POLICY_UPDATED } from "../constants";
import { PublicPage } from "./public-page";

const externalLinkClassName =
  "font-medium break-words text-brand-primary! underline! underline-offset-4";

function Section({ children, id, title }: Readonly<{ children: ReactNode; id: string; title: string }>) {
  return (
    <section
      aria-labelledby={id}
      className="mt-10 max-w-[68ch] text-[15px] leading-relaxed [&_h3]:mt-6 [&_h3]:mb-0 [&_h3]:text-base [&_h3]:font-bold [&_li]:mt-2 [&_p]:mt-3 [&_p]:mb-0 [&_ul]:mt-2 [&_ul]:mb-0 [&_ul]:list-disc [&_ul]:pl-5"
    >
      <h2 className="m-0 text-xl font-bold" id={id}>{title}</h2>
      {children}
    </section>
  );
}

function ExternalLink({ children, href }: Readonly<{ children: ReactNode; href: string }>) {
  return (
    <a className={externalLinkClassName} href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  );
}

/** States what the code does. Change it together with the data the app collects, stores or sends. */
export function PrivacyPolicyPage() {
  return (
    <PublicPage
      description={
        <>
          This policy explains what personal data F-Spark collects, why, who can see it and what
          you can ask for. F-Spark is the project workspace for the EXE101 and EXE201 courses at
          FPT University. Last updated: {PRIVACY_POLICY_UPDATED}.
        </>
      }
      title="Privacy Policy"
    >
      <Section id="collect" title="Data we collect">
        <ul>
          <li>
            <strong>Account:</strong> email address, role, account status and last sign-in time.
            If you use a password, only a hash of it is stored.
          </li>
          <li>
            <strong>Student profile:</strong> name, student code, class, major, cohort and, when
            provided, phone number, date of birth, gender and address.
          </li>
          <li>
            <strong>Mentor and instructor profile:</strong> name, staff or mentor code, phone
            number and expertise. For mentors also job title, company, years of experience and
            LinkedIn link; for instructors also department.
          </li>
          <li>
            <strong>Course work:</strong> groups, projects, tasks, comments, chat messages,
            submissions, contribution percentages, attendance, grades, meetings and end-of-term
            feedback.
          </li>
          <li>
            <strong>Technical data:</strong> your IP address, used to limit repeated sign-in
            attempts. If you turn on browser notifications, also the notification address of your
            browser and its type.
          </li>
        </ul>
        <p>
          Most profile data comes from the university. The rest is what you and your group enter
          while using F-Spark.
        </p>
      </Section>

      <Section id="google" title="Google user data">
        <h3>Sign in with Google</h3>
        <p>
          When you sign in with Google, F-Spark checks the sign-in with Google and uses your
          verified email address to find your account. It does not store your Google name, picture
          or password.
        </p>

        <h3>Google Calendar, for mentors who connect it</h3>
        <p>
          Connecting is optional. F-Spark asks for permission to view and edit events
          (<code className="text-sm whitespace-nowrap">calendar.events</code>) and for your email address.
        </p>
        <ul>
          <li>
            <strong>What we do with it:</strong> add an event to your main calendar when a group
            books a meeting with you, create its Google Meet link, and update or remove that event
            when the meeting changes or is cancelled. F-Spark only works with the events it
            created. It does not read your other events.
          </li>
          <li>
            <strong>What an event contains:</strong> the group and project name, the time, the
            Google Meet link, the booking note, and the email addresses of the group members as
            guests. Google sends them the invitation.
          </li>
          <li>
            <strong>What we store:</strong> the email address of the connected Google account, an
            encrypted access token, the ID of each event F-Spark created and its Google Meet link.
          </li>
          <li>
            <strong>Who sees it:</strong> the meeting time and Google Meet link are shown to the
            group that booked, the mentor and authorised course staff. Your access token is never
            shown to anyone.
          </li>
        </ul>

        <h3>Disconnecting</h3>
        <p>
          Mentors can disconnect in F-Spark at any time. F-Spark then asks Google to withdraw the
          access and deletes the stored token and Google email address. Events already created stay
          in your calendar, and the meeting stays in F-Spark as a course record. You can also
          remove access in your{" "}
          <ExternalLink href="https://myaccount.google.com/permissions">Google Account</ExternalLink>.
        </p>

        <h3>Limited Use</h3>
        <p>
          F-Spark&apos;s use and transfer of information received from Google APIs adheres to the{" "}
          <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </ExternalLink>
          , including the Limited Use requirements. We do not sell Google user data, use it for
          advertising, or use it to train artificial intelligence models.
        </p>
      </Section>

      <Section id="use" title="How we use data">
        <ul>
          <li>To sign you in and show you the pages for your role.</li>
          <li>To run the course: groups, projects, mentoring, attendance and grading.</li>
          <li>To send notifications about your group, meetings and grades.</li>
          <li>To keep the service secure and restore it after a failure.</li>
        </ul>
        <p>We do not show advertising and do not sell personal data.</p>
      </Section>

      <Section id="share" title="Who can see your data">
        <ul>
          <li>
            <strong>Your group, mentor and instructor</strong> see the information they need to
            work with you, such as your name, email, tasks and meetings.
          </li>
          <li>
            <strong>Instructors, heads of subject and administrators</strong> see grades,
            attendance and course records for the courses they manage.
          </li>
          <li>
            <strong>End-of-term feedback</strong> is shown to mentors and instructors without the
            student&apos;s name.
          </li>
          <li>
            <strong>Service providers</strong> process data only to run F-Spark: the providers that
            host it, Google for sign-in and calendar, and your browser&apos;s notification service
            if you turn notifications on.
          </li>
        </ul>
        <p>We may also disclose data when the law requires it.</p>
      </Section>

      <Section id="cookies" title="Cookies">
        <p>
          F-Spark uses one cookie to keep you signed in. It does not use advertising or analytics
          cookies. Google may set its own cookies when you use its sign-in button.
        </p>
      </Section>

      <Section id="retention" title="How long we keep data">
        <p>
          Account and course records are kept for as long as the university needs them to run the
          courses and keep academic records. A mentor&apos;s Google token and Google email address
          are deleted when the mentor disconnects. Backup copies may keep deleted data for a
          limited time until they are replaced.
        </p>
      </Section>

      <Section id="security" title="Security">
        <p>
          Connections to F-Spark are encrypted. Passwords are stored as hashes, Google Calendar
          tokens are stored encrypted, and each role can open only the data it is allowed to see.
        </p>
      </Section>

      <Section id="choices" title="Your choices">
        <p>
          You can ask to see, correct or delete your personal data. Some records, such as grades,
          may have to be kept under university rules. In that case we will tell you.
        </p>
      </Section>

      <Section id="changes" title="Changes to this policy">
        <p>
          When this policy changes, the new version is published on this page with a new date. If
          we want to use Google user data in a new way, we will ask for your consent first.
        </p>
      </Section>

      <Section id="contact" title="Contact">
        {PRIVACY_CONTACT_EMAIL ? (
          <p>
            Questions or requests about your data:{" "}
            <a className={externalLinkClassName} href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
              {PRIVACY_CONTACT_EMAIL}
            </a>
          </p>
        ) : (
          <p>Send questions or requests about your data to the F-Spark administrator of your course.</p>
        )}
      </Section>
    </PublicPage>
  );
}
