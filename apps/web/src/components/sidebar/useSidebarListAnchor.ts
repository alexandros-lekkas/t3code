import { type RefObject, useLayoutEffect } from "react";

import { observeResize } from "~/lib/observeResize";

interface HeldScroll {
  listKey: string;
  scrollHeight: number;
  clientHeight: number;
  /** Distance from the bottom edge, in pixels (0 = resting on the last rows). */
  offset: number;
}

const heldByViewport = new WeakMap<HTMLElement, HeldScroll>();

function offsetFromBottom(viewport: HTMLElement): number {
  return Math.max(0, viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop);
}

/**
 * Anchors the list's scroll to its bottom edge: it opens on its last rows (then shows the open
 * thread), and holds its distance from the bottom while rows or the viewport resize. A new
 * `listKey` (a shelf opens, search starts) or `paused` (a drag) leaves the scroll where it is.
 */
export function useSidebarListAnchor(
  contentRef: RefObject<HTMLElement | null>,
  listKey: string,
  paused: boolean,
) {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- holds the scroll viewport's distance from its bottom edge across row and viewport resizes
  useLayoutEffect(() => {
    const content = contentRef.current;
    const viewport = content?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;
    if (!content || !viewport) return;
    if (!heldByViewport.has(viewport)) {
      viewport.scrollTop = viewport.scrollHeight;
      content
        .querySelector<HTMLElement>('[aria-current="page"]')
        ?.scrollIntoView({ block: "nearest" });
    }
    const held: HeldScroll = {
      listKey,
      scrollHeight: viewport.scrollHeight,
      clientHeight: viewport.clientHeight,
      offset: offsetFromBottom(viewport),
    };
    heldByViewport.set(viewport, held);
    if (paused) return;
    const record = () => {
      held.offset = offsetFromBottom(viewport);
    };
    const hold = () => {
      const { scrollHeight, clientHeight } = viewport;
      if (held.scrollHeight === scrollHeight && held.clientHeight === clientHeight) return;
      held.scrollHeight = scrollHeight;
      held.clientHeight = clientHeight;
      const next = Math.max(0, scrollHeight - clientHeight - held.offset);
      if (Math.abs(viewport.scrollTop - next) >= 1) viewport.scrollTop = next;
    };
    viewport.addEventListener("scroll", record, { passive: true });
    const stopObservingContent = observeResize(content, hold);
    const stopObservingViewport = observeResize(viewport, hold);
    return () => {
      viewport.removeEventListener("scroll", record);
      stopObservingContent();
      stopObservingViewport();
    };
  }, [contentRef, listKey, paused]);
}
