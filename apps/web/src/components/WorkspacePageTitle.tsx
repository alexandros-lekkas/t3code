import type { ReactNode } from "react";
import { useId, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";

/**
 * With the nav rail, the page's leading title is portaled into a slot fixed right after the
 * back/forward pair, so it never moves or remounts as the list column opens and closes.
 * Without the rail there is no slot and the title stays in the page's own top bar.
 */
interface PageTitleSlotState {
  readonly slot: HTMLElement | null;
  /** Titles of pages on screen, latest last; hidden kept-alive pages drop out with their effects. */
  readonly claims: ReadonlyArray<string>;
}

const usePageTitleSlotStore = create<PageTitleSlotState>()(() => ({ slot: null, claims: [] }));

function setPageTitleSlot(slot: HTMLElement | null) {
  usePageTitleSlotStore.setState({ slot });
}

/** The titlebar's title spot after the back/forward pair, filled by the page's `WorkspacePageTitle`. */
export function PageTitleSlot(props: { readonly className?: string }) {
  return <div ref={setPageTitleSlot} className={props.className} data-page-title-slot="" />;
}

/** Wraps a page's leading title, rendering it in the titlebar slot while that exists. */
export function WorkspacePageTitle(props: { readonly children: ReactNode }) {
  const id = useId();
  const slot = usePageTitleSlotStore((state) => (state.claims.at(-1) === id ? state.slot : null));
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- registers this mounted title with the titlebar slot's store
  useLayoutEffect(() => {
    usePageTitleSlotStore.setState((state) => ({
      claims: [...state.claims.filter((claim) => claim !== id), id],
    }));
    return () =>
      usePageTitleSlotStore.setState((state) => ({
        claims: state.claims.filter((claim) => claim !== id),
      }));
  }, [id]);
  return slot ? createPortal(props.children, slot) : props.children;
}
