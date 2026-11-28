import type { ComponentPropsWithoutRef } from "react";

import { cn } from "../lib/utils";

export type WorkspacePageWidth = "readable" | "wide" | "expanded";

// The border box adds the gutter and the column inset on both sides, so the
// content box lands on the composer's edges (index.css, --content-*).
const READABLE_CLASS =
  "max-w-[calc(var(--content-max-width)+2*var(--content-gutter))] px-[calc(var(--content-gutter)+var(--chat-content-inset))]";
const WIDE_CLASS =
  "max-w-[calc(var(--content-wide-max-width)+2*var(--content-gutter))] px-[calc(var(--content-gutter)+var(--chat-content-inset))]";

const WIDTH_CLASS: Record<WorkspacePageWidth, string> = {
  readable: READABLE_CLASS,
  wide: WIDE_CLASS,
  expanded: WIDE_CLASS,
};

/**
 * The content column of settings, usage and the list pages. Shares the chat
 * column's width, gutter and centering. Render it as a direct child of the
 * page's full-width scroller, since the gutter resolves against its
 * containing block.
 */
export function WorkspacePageContainer({
  width = "readable",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { readonly width?: WorkspacePageWidth }) {
  return (
    <div
      className={cn("mx-auto flex w-full flex-col gap-6 pt-6 pb-12", WIDTH_CLASS[width], className)}
      {...props}
    />
  );
}
