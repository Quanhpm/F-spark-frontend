import Link from "next/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/components";

const containerClassName = "mx-auto w-full max-w-[1080px] px-4 sm:px-8";
const linkClassName =
  "inline-flex min-h-11 items-center rounded-lg font-medium hover:text-brand-primary! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary";

type PublicPageProps = Readonly<{
  children: ReactNode;
  description: ReactNode;
  /** Short statements under the introduction, for people who read nothing else. */
  highlights: ReadonlyArray<{ text: string; title: string }>;
  highlightsLabel: string;
  illustration: ReactNode;
  note?: ReactNode;
  title: string;
}>;

/** Frame of the pages anyone can read without signing in. */
export function PublicPage({
  children,
  description,
  highlights,
  highlightsLabel,
  illustration,
  note,
  title,
}: PublicPageProps) {
  return (
    <div className="flex min-h-svh flex-col bg-surface font-sans text-foreground">
      <header className="border-b border-border-warm bg-surface">
        <div className={`${containerClassName} flex items-center justify-between gap-4 py-2`}>
          <Link aria-label="About F-Spark" className={linkClassName} href="/about">
            <BrandLogo />
          </Link>
          <Link
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 text-sm font-medium text-white! transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary focus-visible:ring-offset-2"
            href="/login"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="relative overflow-hidden border-b border-border-warm bg-surface-warm">
          <div
            aria-hidden="true"
            className="absolute inset-0 [background-image:linear-gradient(rgba(240,84,35,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(240,84,35,0.09)_1px,transparent_1px)] [background-size:35px_35px] [mask-image:linear-gradient(to_left,#000,transparent_70%)]"
          />
          <div className={`${containerClassName} relative pt-10 pb-10 sm:pt-14 sm:pb-14`}>
            <div className="grid items-center gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
              <div>
                <h1 className="m-0 text-[40px] leading-[1.05] font-bold tracking-[-0.02em] text-balance sm:text-6xl">
                  {title}
                </h1>
                <p className="mt-5 mb-0 max-w-[58ch] text-base leading-relaxed text-foreground/80 sm:text-lg">
                  {description}
                </p>
                {note && <p className="mt-4 mb-0 text-sm text-foreground/70">{note}</p>}
              </div>
              <div className="mx-auto w-full max-w-[320px] md:max-w-none">{illustration}</div>
            </div>

            <section aria-label={highlightsLabel} className="mt-10 sm:mt-12">
              <ul className="m-0 grid list-none gap-x-8 gap-y-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
                {highlights.map((item) => (
                  <li className="border-t-2 border-foreground pt-3.5" key={item.title}>
                    <strong className="block text-base leading-snug font-bold">{item.title}</strong>
                    <span className="mt-1.5 block text-sm leading-relaxed text-foreground/75">
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className={`${containerClassName} py-10 sm:py-16`}>{children}</div>
      </main>

      <footer className="border-t border-border-warm bg-surface">
        <div
          className={`${containerClassName} flex flex-wrap items-center justify-between gap-x-6 py-3 text-sm text-muted`}
        >
          <span>&copy; 2026 F-Spark</span>
          <nav aria-label="Public pages" className="flex gap-6">
            <Link className={linkClassName} href="/about">About</Link>
            <Link className={linkClassName} href="/privacy">Privacy Policy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
