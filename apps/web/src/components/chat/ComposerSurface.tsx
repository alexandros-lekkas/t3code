import type { ComponentProps } from "react";

import { cn } from "~/lib/utils";

// The card's fill: a solid raised surface with the faint top-to-bottom sheen.
const fillClasses =
  "before:pointer-events-none before:absolute before:inset-0 before:rounded-3xl before:bg-linear-to-b before:from-(--surface-raised-sheen-top) before:to-(--surface-raised-sheen-bottom) before:bg-(--chat-composer-glass-surface)";

function Shell({
  contextRow = false,
  className,
  ...props
}: ComponentProps<"div"> & { contextRow?: boolean }) {
  return (
    <div
      data-slot="composer-shell"
      data-context-row={contextRow || undefined}
      data-with-context={contextRow || undefined}
      className={cn(
        "@container/composer-surface group/composer-surface chat-content-lane relative isolate",
        "[--chat-composer-drawer-inset:1.375rem] [--chat-composer-glass-surface:var(--message-surface)] [--chat-composer-outline:rgb(0_0_0/8%)]",
        "dark:[--chat-composer-glass-surface:var(--composer-surface,var(--message-surface))] dark:[--surface-raised-shadow:var(--surface-halo,0_1px_2px_rgb(0_0_0/30%))] dark:[--corner-glow:4%] dark:[--corner-glow-top:2.8%] dark:[--surface-raised-sheen-top:transparent] dark:[--surface-raised-sheen-bottom:transparent] dark:[--chat-composer-highlight:transparent] dark:[--surface-raised-edge-top:var(--surface-edge,rgb(255_255_255/4%))] dark:[--surface-raised-edge-side:var(--surface-edge,rgb(255_255_255/4%))] dark:[--surface-raised-edge-bottom:var(--surface-edge,rgb(255_255_255/4%))] dark:[--chat-composer-outline:var(--surface-edge,rgb(255_255_255/4%))]",
        "[html[data-theme-id]_&]:[--chat-composer-glass-surface:var(--message-surface)] [html[data-theme-id]_&]:[--chat-composer-outline:var(--app-theme-toolbar-border)]",
        "dark:[html[data-theme-id]:not([data-theme-id=t3-chat])_&]:[--chat-composer-highlight:color-mix(in_srgb,var(--app-theme-input)_12%,transparent)] dark:[html[data-theme-id]:not([data-theme-id=t3-chat])_&]:[--chat-composer-outline:color-mix(in_srgb,var(--app-theme-input)_30%,var(--background))]",
        "dark:[html[data-theme-id=t3-chat]_&]:[--chat-composer-highlight:color-mix(in_srgb,#432d48_12%,transparent)] dark:[html[data-theme-id=t3-chat]_&]:[--chat-composer-outline:#241e28]",
        fillClasses,
        "before:z-0 has-data-[composer-banner-surface=attached]:before:hidden",
        // With a context row below, the card paints its own fill (see Host): the row is a
        // tray tucked under the card, so the fill stops at the card's bottom edge.
        "data-context-row:before:hidden",
        className,
      )}
      {...props}
    />
  );
}

const outlineClasses =
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:surface-raised-edge dark:after:p-0.5!";

function Host({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="composer-host"
      className={cn(
        // A few levels of rim on the top and left, a one-pixel shade on the right and
        // below, no bright ring.
        "relative z-10 w-full rounded-3xl shadow-(--surface-raised-shadow) after:z-1",
        fillClasses,
        "before:-z-1 before:hidden group-data-context-row/composer-surface:before:block",
        outlineClasses,
        "group-has-data-[composer-banner-surface=attached]/composer-surface:shadow-none group-has-data-[composer-banner-surface=attached]/composer-surface:before:hidden group-has-data-[composer-banner-surface=attached]/composer-surface:after:hidden",
        className,
      )}
      {...props}
    />
  );
}

function Main({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-chat-composer-main-surface="true"
      className={cn(
        "group relative z-10 rounded-3xl p-px",
        outlineClasses,
        "after:z-20 after:hidden group-has-data-[composer-banner-surface=attached]/composer-surface:after:block",
        "group-has-data-[composer-banner-surface=attached]/composer-surface:bg-(--chat-composer-glass-surface)",
        "group-has-data-[composer-banner-surface=attached]/composer-surface:shadow-composer dark:group-has-data-[composer-banner-surface=attached]/composer-surface:shadow-none",
        "group-has-data-[composer-banner-surface=attached]/composer-surface:**:data-[chat-composer-mobile-collapsed=true]:min-h-[calc(1rem+1px)]",
        className,
      )}
      {...props}
    />
  );
}

/** A tray tucked under the card (environment, worktree, branch): its top 1rem sits behind the card, so its fill, hairline and shadow start at the card's bottom edge. */
function ContextStrip({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="composer-context-strip"
      className={cn(
        "group/composer-context relative isolate mx-auto -mt-4 flex w-[calc(100%-2*var(--chat-composer-drawer-inset))] items-center gap-2 overflow-x-clip overflow-y-visible px-2 pt-5 pb-1 text-muted-foreground",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-4 before:bottom-0 before:-z-1 before:rounded-b-2xl before:border before:border-t-0 before:border-(--chat-composer-outline) before:bg-(--chat-composer-glass-surface) before:shadow-(--surface-raised-shadow)",
        "dark:before:border-x-2 dark:before:border-b-2 dark:before:bg-composer-seam-below",
        className,
      )}
      {...props}
    />
  );
}

export const ComposerSurface = { Shell, Host, Main, ContextStrip };
