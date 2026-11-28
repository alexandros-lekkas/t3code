import type { LucideIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";

export interface SidebarShelfSegment {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly label: string;
  readonly count: number;
  /** An empty shelf dims and cannot be chosen; the first segment always can. */
  readonly selectable: boolean;
}

/** Counts past two digits read "99+"; the tooltip and label keep the number. */
function formatShelfCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/**
 * The count bar over the search dock: the active list, then one segment per shelf. It spans the
 * dock's width, splits it into equal segments and slides one highlight between them. Choosing a
 * shelf opens it in the list; the list's own shelf headings stay the drop targets.
 */
export function SidebarShelfBar({
  ariaLabel,
  segments,
  selectedIndex,
  onSelect,
}: {
  ariaLabel: string;
  segments: ReadonlyArray<SidebarShelfSegment>;
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-testid="sidebar-shelf-bar"
      className="relative isolate mb-2.5 flex h-9 w-full rounded-rail bg-(--sidebar-shelf-bar) p-0.5"
    >
      {/* One highlight, one segment wide, glides to the selected segment. */}
      <span
        aria-hidden
        className="corner-glow absolute inset-y-0.5 left-0.5 -z-10 rounded-lg border border-(--surface-edge,transparent) bg-(--sidebar-shelf-selected) shadow-(--surface-halo,none) transition-transform duration-(--motion-duration-base) ease-out [--corner-glow-top:0.8%] [--corner-glow:0%] [--surface-edge:rgb(255_255_255/1.2%)] motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.25rem) / ${segments.length})`,
          transform: `translateX(${selectedIndex * 100}%)`,
        }}
      />
      {segments.map((segment, index) => {
        const selected = index === selectedIndex;
        const Icon = segment.icon;
        const label = `${segment.label} (${segment.count})`;
        return (
          <Tooltip key={segment.id}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={label}
                  aria-disabled={segment.selectable ? undefined : true}
                  data-shelf-segment={segment.id}
                  // A click never parks focus on the segment, so no ring lingers over the highlight.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (segment.selectable) onSelect(index);
                  }}
                  className={cn(
                    "flex min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs tabular-nums outline-none transition-[color,opacity] duration-(--motion-duration-base) ease-standard focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-3.5 [&_svg]:shrink-0",
                    selected
                      ? "text-sidebar-foreground"
                      : segment.selectable
                        ? "text-(--sidebar-shelf-muted,var(--nav-rail-muted)) hover:text-sidebar-foreground"
                        : "cursor-default text-(--sidebar-shelf-muted,var(--nav-rail-muted)) opacity-45",
                  )}
                />
              }
            >
              <Icon aria-hidden />
              <span>{formatShelfCount(segment.count)}</span>
            </TooltipTrigger>
            <TooltipPopup side="top">{label}</TooltipPopup>
          </Tooltip>
        );
      })}
    </div>
  );
}
