/**
 * Marks the layout root while a panel's animated width change squeezes the page beside it; CSS
 * (`[data-layout-resizing]` in index.css) fades that page out and back in at its new width.
 * Handle drags and window resizes run no CSS transition, so they stay live.
 */
export function layoutResizeFade(root: HTMLElement | null): (() => void) | undefined {
  if (root === null) return undefined;
  // What each transitioning panel squeezes: the whole page (a sidebar) or the chat column beside it.
  const resizing = new Map<EventTarget, "page" | "column">();
  const scopeOf = (event: TransitionEvent) => {
    if (event.propertyName !== "width" || !(event.target instanceof HTMLElement)) return null;
    if (event.target.dataset.slot === "sidebar-gap") return "page";
    return event.target.dataset.layoutResizePanel === undefined ? null : "column";
  };
  const sync = () => {
    const scopes = new Set(resizing.values());
    if (scopes.size === 0) delete root.dataset.layoutResizing;
    else root.dataset.layoutResizing = scopes.has("page") ? "page" : "column";
  };

  const finish = (target: EventTarget) => {
    if (resizing.delete(target)) sync();
  };
  const start = (event: TransitionEvent) => {
    const scope = scopeOf(event);
    if (scope === null || !(event.target instanceof HTMLElement)) return;
    const target = event.target;
    resizing.set(target, scope);
    sync();
    // A panel that unmounts when it finishes closing never reports its transition's end.
    const durationMs = Number.parseFloat(getComputedStyle(target).transitionDuration) * 1000;
    setTimeout(() => finish(target), (Number.isFinite(durationMs) ? durationMs : 0) + 80);
  };
  const end = (event: TransitionEvent) => {
    if (event.target !== null) finish(event.target);
  };

  root.addEventListener("transitionrun", start);
  root.addEventListener("transitionend", end);
  root.addEventListener("transitioncancel", end);
  return () => {
    root.removeEventListener("transitionrun", start);
    root.removeEventListener("transitionend", end);
    root.removeEventListener("transitioncancel", end);
    delete root.dataset.layoutResizing;
  };
}
