import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

/**
 * The sidebar list's shared surfaces, so cards, rows and group headings read the same in every
 * section: cards sit `--sidebar-card-gap` apart on the card fill, the open one a step up with
 * the corner light; a heading is a label, a "(N)" count, a hairline and a chevron.
 */

const ROW_FOCUS_CLASS_NAME =
  "outline-none select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/** A one-line row's surface without its tones. */
export const SIDEBAR_ROW_CLASS_NAME = cn(
  "group/sidebar-row relative w-full min-w-0 cursor-pointer overflow-hidden rounded-lg text-left",
  ROW_FOCUS_CLASS_NAME,
);

/** A card's surface without its tones. */
export const SIDEBAR_CARD_CLASS_NAME = cn(
  "group/sidebar-row sidebar-row-motion relative w-full min-w-0 cursor-pointer overflow-hidden rounded-rail text-left",
  ROW_FOCUS_CLASS_NAME,
);

/** The card's resting tone: the raised card surface over the column. */
export const SIDEBAR_CARD_REST_CLASS_NAME = "state-hover bg-(--sidebar-card)";

/** The open card: one fill step up, lit from its top-left corner. */
export const SIDEBAR_CARD_SELECTED_CLASS_NAME =
  "state-selected corner-glow [--corner-glow-border:0px]";

/**
 * Any row or card holding an unsent draft: a faint warm wash that carries through hover and
 * selection. Its title takes `SIDEBAR_DRAFT_TITLE_CLASS_NAME` in place of the resting tones.
 */
export const SIDEBAR_DRAFT_CLASS_NAME = "sidebar-draft";
export const SIDEBAR_DRAFT_TITLE_CLASS_NAME =
  "text-[color-mix(in_srgb,var(--warning-foreground)_22%,var(--foreground))]";

/** A card's three lines inside 12px insets: 20px head, 20px title, 16px meta, 4px apart. */
export const SIDEBAR_CARD_BODY_CLASS_NAME =
  "relative z-10 flex h-[5.5rem] min-w-0 flex-col justify-center px-(--sidebar-row-content-inset) py-(--sidebar-content-inset)";
export const SIDEBAR_CARD_HEAD_LINE_CLASS_NAME = "flex h-5 min-w-0 items-center gap-1.5";
export const SIDEBAR_CARD_TITLE_LINE_CLASS_NAME = "mt-1 flex h-5 min-w-0 items-center gap-1.5";
/** Barely there at rest, a step up when the card is selected. */
export const SIDEBAR_CARD_META_LINE_CLASS_NAME =
  "mt-1 flex h-4 min-w-0 items-center gap-1.5 text-xs text-foreground/12 transition-colors duration-(--motion-duration-base) group-[.state-selected]/sidebar-row:text-foreground/23 motion-reduce:transition-none";
/** The label on a card's first line: the project it belongs to. */
export const SIDEBAR_CARD_LABEL_CLASS_NAME =
  "min-w-0 flex-1 truncate text-xs font-medium text-secondary-label";

const headerTones = {
  muted: { label: "text-sidebar-muted-foreground/60", line: "bg-sidebar-border/60" },
  emphasized: { label: "text-sidebar-foreground/80", line: "bg-sidebar-foreground/25" },
  accent: { label: "text-primary", line: "bg-primary/50" },
} as const;

export type SidebarGroupHeaderTone = keyof typeof headerTones;

/** The heading's box; the heading itself is the toggle button inside it. */
export function sidebarGroupHeaderClassName(tone: SidebarGroupHeaderTone = "muted") {
  return cn(
    "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-xs font-medium select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
    headerTones[tone].label,
  );
}

/**
 * What a group heading shows: an optional icon, the label, its "(N)" count, a hairline and the
 * disclosure chevron. `trailing` sits between the hairline and the chevron.
 */
export function SidebarGroupHeaderContent(props: {
  icon?: ReactNode;
  label: ReactNode;
  count?: number | undefined;
  tone?: SidebarGroupHeaderTone;
  expanded: boolean;
  trailing?: ReactNode;
}) {
  return (
    <>
      {props.icon}
      <span className="min-w-0 shrink truncate">{props.label}</span>
      {props.count !== undefined ? (
        <span className="-ms-1 shrink-0 tabular-nums">({props.count})</span>
      ) : null}
      <span
        aria-hidden
        className={cn("h-px min-w-2 flex-1", headerTones[props.tone ?? "muted"].line)}
      />
      {props.trailing}
      <ChevronDownIcon
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 transition-transform duration-(--motion-duration-fast) motion-reduce:transition-none",
          !props.expanded && "-rotate-90",
        )}
      />
    </>
  );
}
