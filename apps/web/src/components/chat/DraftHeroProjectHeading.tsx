import { useGT } from "gt-react";
import type { ReactNode } from "react";

import { HeroHeadline, HeroPhrase } from "./HeroHeadline";

const PROJECT_SLOT = "";

export function DraftHeroProjectHeading({
  children,
  projectName,
}: {
  children: ReactNode;
  projectName: string;
}) {
  const gt = useGT();
  // One sentence for translators; the layout places the project picker at the placeholder.
  const sentence = gt("What should we build in {project}?", { project: PROJECT_SLOT });
  const [before = "", after = ""] = sentence.split(PROJECT_SLOT);
  return (
    <HeroHeadline label={sentence.replace(PROJECT_SLOT, projectName)}>
      {before}
      {/* The picker and what follows it wrap to the next line whole when they do not fit. */}
      <HeroPhrase>
        <span className="flex min-w-0 shrink items-baseline">{children}</span>
        {after ? (
          <span aria-hidden className="shrink-0 whitespace-pre">
            {after}
          </span>
        ) : null}
      </HeroPhrase>
    </HeroHeadline>
  );
}
