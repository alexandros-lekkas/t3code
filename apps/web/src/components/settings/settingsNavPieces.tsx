import type { ComponentProps, ReactNode } from "react";

import { cn } from "../../lib/utils";

/**
 * The settings nav's list pieces, in the look of the sidebar's own rows: a
 * 32px row (40px with a second line) that carries its hover and selected
 * fill, a group heading with a hairline, and the search field's frame.
 */
export function settingsNavRowClassName(options: {
  readonly selected: boolean;
  readonly lines?: 1 | 2;
  readonly className?: string | false | null | undefined;
}): string {
  return cn(
    "group/sidebar-row relative flex w-full min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-lg px-2.5 text-left",
    "outline-none select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    options.lines === 2 ? "h-10" : "h-8",
    options.selected ? "state-selected" : "state-hover",
    options.className,
  );
}

export const SETTINGS_NAV_ICON_CLASS_NAME = "size-4 shrink-0 text-sidebar-muted-foreground";

/** Rows sit one row gap apart. */
export const SETTINGS_NAV_LIST_CLASS_NAME =
  "relative flex min-w-0 flex-col gap-(--sidebar-row-gap)";

/** A group's heading: its label, then a hairline to the column's edge. */
export function SettingsNavGroupHeader({
  children,
  className,
  hidden = false,
  ...props
}: Omit<ComponentProps<"h3">, "hidden"> & {
  children: ReactNode;
  /** Names its group for assistive tech without drawing a heading. */
  hidden?: boolean;
}) {
  if (hidden) {
    return (
      <h3 {...props} className="sr-only">
        {children}
      </h3>
    );
  }
  return (
    <h3
      {...props}
      className={cn(
        "mx-0.5 flex h-8 min-w-0 items-center text-xs font-medium text-sidebar-muted-foreground/60",
        className,
      )}
    >
      <span className="flex h-full min-w-0 flex-1 items-center gap-2 px-2">
        <span className="min-w-0 shrink truncate">{children}</span>
        <span aria-hidden className="h-px min-w-2 flex-1 bg-sidebar-border/60" />
      </span>
    </h3>
  );
}

/** A row's muted second line; it brightens a step while the row is selected. */
export function SettingsNavRowSubtitle({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={cn(
        "flex h-4 min-w-0 items-center gap-1.5 overflow-hidden text-xs text-muted-foreground group-[.state-selected]/sidebar-row:text-secondary-label",
        className,
      )}
    />
  );
}

/** The search field's frame: a 36px rail holding the icon, the query and its trailing control. */
export function SettingsNavSearchField({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      data-slot="search-field"
      className={cn(
        "corner-glow relative flex h-9 min-w-0 items-center gap-2 rounded-rail border border-(--surface-edge,rgb(255_255_255/6%)) bg-(--sidebar-input-surface,var(--message-surface)) pr-1 pl-2.5 text-sm shadow-(--surface-halo,none) transition-colors [--corner-glow-top:1%] [--corner-glow:1%] focus-within:border-foreground/25",
        className,
      )}
    />
  );
}
