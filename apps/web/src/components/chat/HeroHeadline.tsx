import type { ComponentProps, ReactNode, Ref } from "react";

import { cn } from "~/lib/utils";
import { InlineButton } from "../ui/button";

/**
 * The large sentence over an empty thread's composer. It is plain inline text, centred over
 * the composer: a phrase that no longer fits wraps to the next line whole (pretty, not
 * balanced, so the words before it stay together), and names truncate before a phrase
 * outgrows its line, so the heading never runs past the column.
 */
export function HeroHeadline({
  ref,
  label,
  className,
  children,
}: {
  readonly ref?: Ref<HTMLHeadingElement>;
  /** The whole sentence, since its pickers would otherwise read as widget state. */
  readonly label?: string | undefined;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="@container flex w-full min-w-0 flex-col items-center">
      <h1
        ref={ref}
        // Fluid between xl and 3xl with the column's width.
        style={{ fontSize: "clamp(var(--text-xl), 3cqw, var(--text-3xl))" }}
        aria-label={label}
        className={cn(
          "w-full text-pretty text-center font-normal text-xl text-foreground tracking-tight",
          className,
        )}
      >
        {children}
      </h1>
    </div>
  );
}

/**
 * Words that stay on one line together, such as "<project>?". The phrase moves to the next
 * line rather than splitting, and its names shrink (truncating) when even a line of its own
 * is too narrow.
 */
export function HeroPhrase(props: { readonly children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-baseline whitespace-nowrap align-baseline">
      {props.children}
    </span>
  );
}

/**
 * A name in the sentence that opens a picker. Pass it as a trigger's `render`; the visible
 * name is its accessible name, so the sentence reads naturally. At rest it is only the
 * brighter, medium-weight name; the underline appears on hover.
 */
export function HeroPickerButton({ className, ...props }: ComponentProps<typeof InlineButton>) {
  return (
    <InlineButton
      weight="medium"
      {...props}
      className={cn("pointer-events-auto min-w-0 max-w-full shrink align-baseline", className)}
    />
  );
}

/** A name in the sentence: its icon and text, truncating with an ellipsis. */
export function HeroName(props: {
  readonly text: string;
  readonly icon?: ReactNode;
  /** A stand-in such as "No project", which reads muted and without an icon. */
  readonly placeholder?: boolean;
}) {
  return (
    <span
      className={cn(
        "block min-w-0 max-w-[14em] truncate font-medium",
        props.placeholder && "text-muted-foreground",
      )}
    >
      {props.placeholder ? null : props.icon}
      {props.text}
    </span>
  );
}
