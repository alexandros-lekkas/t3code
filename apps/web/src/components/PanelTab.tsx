import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "~/lib/utils";

function Body({ active, className, ...props }: ComponentProps<"div"> & { active: boolean }) {
  return (
    <div
      data-slot="panel-tab"
      data-active={active ? "" : undefined}
      className={cn(
        "group/panel-tab flex h-6 min-w-0 cursor-pointer items-center gap-0.5 rounded-md ps-1.5 pe-2 text-xs transition-colors duration-(--motion-duration-fast) ease-out",
        active
          ? "bg-accent text-foreground"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

// Whichever layer is arriving waits 50ms (a transition takes the delay of the state it
// enters), so the outgoing one is mostly gone first and the swap reads as a crossfade.
const SWAP_LAYER =
  "absolute inset-0 flex items-center justify-center transition-[opacity,scale] duration-(--motion-duration-fast) ease-out";

/** The tab's 12px icon in a 16px slot; the slot is the close button, and the × crossfades over the icon. */
function Icon({
  label,
  onClose,
  className,
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-slot="panel-tab-icon"
      onClick={onClose}
      className={cn(
        "group/panel-tab-close relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none transition-colors duration-(--motion-duration-fast) ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          SWAP_LAYER,
          "delay-50 group-hover/panel-tab:opacity-0 group-hover/panel-tab:delay-0 group-focus-visible/panel-tab-close:opacity-0 group-focus-visible/panel-tab-close:delay-0 motion-safe:group-hover/panel-tab:scale-75 motion-safe:group-focus-visible/panel-tab-close:scale-75",
        )}
      >
        <span className="relative flex size-3 items-center justify-center [&_img]:size-3 [&_svg]:size-3">
          {children}
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          SWAP_LAYER,
          "opacity-0 group-hover/panel-tab:opacity-100 group-hover/panel-tab:delay-50 group-focus-visible/panel-tab-close:opacity-100 group-focus-visible/panel-tab-close:delay-50 motion-safe:scale-75 motion-safe:group-hover/panel-tab:scale-100 motion-safe:group-focus-visible/panel-tab-close:scale-100",
        )}
      >
        <X className="size-3" />
      </span>
    </button>
  );
}

function Label({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="panel-tab-label"
      className={cn(
        "flex min-w-0 flex-1 cursor-pointer items-center rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}

/** A small icon button that stays in view, such as a tab's mute toggle. */
function Action({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="panel-tab-action"
      className={cn(
        "flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none transition-colors duration-(--motion-duration-fast) ease-out hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}

/** A closable panel tab: compact and as wide as its title, icon first, the selected one a quiet fill. */
export const PanelTab = { Body, Icon, Label, Action };
