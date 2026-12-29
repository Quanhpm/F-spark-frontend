"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/shared/lib";

type PageContentsProps = Readonly<{
  sections: ReadonlyArray<{ id: string; title: string }>;
}>;

/** Links to the sections: beside the text on wide screens, a folded list above it on narrow ones. */
export function PageContents({ sections }: PageContentsProps) {
  const [activeId, setActiveId] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    function update() {
      const page = document.documentElement;
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 4;
      const passed = sections.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= window.innerHeight * 0.3;
      });
      setActiveId((atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]))?.id);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  return (
    <>
      <details className="group mb-10 rounded-xl border border-border lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary [&::-webkit-details-marker]:hidden">
          On this page
          <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={18} />
        </summary>
        <ul className="m-0 list-none border-t border-border p-2">
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a className="flex min-h-11 items-center rounded-lg px-2 text-sm hover:bg-background" href={`#${id}`}>
                {title}
              </a>
            </li>
          ))}
        </ul>
      </details>

      <nav aria-label="On this page" className="sticky top-10 hidden self-start lg:block">
        <ul className="m-0 list-none border-l border-border p-0">
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a
                aria-current={activeId === id ? "true" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-2 pl-4 text-sm leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary",
                  activeId === id
                    ? "border-brand-primary font-bold text-foreground!"
                    : "border-transparent text-muted! hover:text-foreground!",
                )}
                href={`#${id}`}
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
