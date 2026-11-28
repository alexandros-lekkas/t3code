import type * as React from "react";

import { cn } from "~/lib/utils";

function Kbd({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<"kbd"> & {
  /** `outline` draws a physical key, so the hint stays distinct inside surrounding text. */
  variant?: "default" | "outline";
  size?: "default" | "sm";
}) {
  return (
    <kbd
      className={cn(
        "pointer-events-none inline-flex select-none items-center justify-center gap-1 rounded px-1 font-medium font-sans text-xs whitespace-nowrap [&_svg:not([class*='size-'])]:size-3",
        size === "sm" ? "h-4 min-w-4 leading-none" : "h-5 min-w-5",
        variant === "outline"
          ? "border border-border bg-background text-foreground"
          : "bg-muted text-muted-foreground",
        className,
      )}
      data-slot="kbd"
      {...props}
    />
  );
}

function KbdGroup({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn("inline-flex items-center gap-1", className)}
      data-slot="kbd-group"
      {...props}
    />
  );
}

export { Kbd, KbdGroup };
