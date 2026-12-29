import Link from "next/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/components";

const linkClassName =
  "inline-flex min-h-11 items-center rounded-lg font-medium hover:text-brand-primary! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary";

type PublicPageProps = Readonly<{
  children: ReactNode;
  description: ReactNode;
  title: string;
}>;

/** Frame of the pages anyone can read without signing in. */
export function PublicPage({ children, description, title }: PublicPageProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-[860px] items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <Link aria-label="About F-Spark" className={linkClassName} href="/about">
            <BrandLogo />
          </Link>
          <Link
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-4 text-sm font-medium text-white! hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary focus-visible:ring-offset-2"
            href="/login"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[860px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="m-0 text-3xl leading-tight font-bold sm:text-4xl">{title}</h1>
        <div className="mt-3 max-w-[68ch] text-base leading-relaxed text-muted">{description}</div>
        {children}
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-x-6 px-4 py-3 text-sm text-muted sm:px-6">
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
