import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * How a panel moves around the page's cross-fade. Entering, it slides in over the old page and the
 * fade fills the rest of that slide, so both land together. Leaving, the page fades to its new
 * width under the panel, which then slides away. Without a motion only the content fades.
 */
export type LayoutCrossfadeMotion = "sidebar-enter" | "sidebar-exit" | "panel-enter" | "panel-exit";

export interface LayoutCrossfadeOptions {
  /** The element whose box changes: snapshotted before and after, then cross-faded in place. */
  readonly content: Element | null;
  readonly motion?: LayoutCrossfadeMotion | undefined;
}

// The fade is shorter than the panel's slide (the base tier against the panel tier, 220 of
// 300ms): the page does not travel, it appears in a new box.
const FADE_SHARE = 0.75;
// A leaving panel starts this much of the fade before the fade ends, so the two read as one move.
const EXIT_OVERLAP_SHARE = 0.35;
const FALLBACK_DIP_OPACITY = 0.4;

const ROOT_ATTRIBUTE = "data-layout-crossfade";
const CONTENT_ATTRIBUTE = "data-layout-crossfade-content";
const ROOT_PROPERTIES = [
  "--layout-crossfade-duration",
  "--layout-crossfade-delay",
  "--layout-crossfade-slide-duration",
  "--layout-crossfade-slide-delay",
  "--layout-crossfade-clip-left",
] as const;

interface Batch {
  readonly updates: Array<() => void>;
  readonly settled: Array<() => void>;
  options: LayoutCrossfadeOptions;
}

interface Run extends Batch {
  /** True once the new layout is in the DOM: later updates need a run of their own. */
  updated: boolean;
  /** Writes the root's timings and marks for the options of the last update to join. */
  readonly mark: (options: LayoutCrossfadeOptions) => void;
}

let active: Run | null = null;
/** Updates that arrived after `active` showed its new layout: together they are the next run. */
let pending: Batch | null = null;

function panelAnimationDurationMs(): number {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  // The app shell sets this only while the panel-animations setting, reduced motion and route
  // changes all allow motion.
  const shell = document.querySelector('[data-panel-animations="true"]');
  if (shell === null) return 0;
  const duration = Number.parseFloat(
    getComputedStyle(shell).getPropertyValue("--panel-animation-duration"),
  );
  return Number.isFinite(duration) ? duration : 0;
}

/** The left edge the main sidebar slides out from; nothing of the run is drawn before it. */
function sidebarEdgeLeft(): number {
  const gap = document.querySelector("[data-app-sidebar]")?.previousElementSibling;
  return gap?.getBoundingClientRect().left ?? 0;
}

function setRootTimings(options: LayoutCrossfadeOptions, slideMs: number): number {
  const root = document.documentElement;
  const fadeMs = Math.round(slideMs * FADE_SHARE);
  const entering = options.motion?.endsWith("enter") === true;
  const exiting = options.motion?.endsWith("exit") === true;
  const values = [
    `${fadeMs}ms`,
    `${entering ? slideMs - fadeMs : 0}ms`,
    `${slideMs}ms`,
    `${exiting ? Math.round(fadeMs * (1 - EXIT_OVERLAP_SHARE)) : 0}ms`,
    `${sidebarEdgeLeft()}px`,
  ];
  ROOT_PROPERTIES.forEach((property, index) => root.style.setProperty(property, values[index]!));
  root.setAttribute(ROOT_ATTRIBUTE, options.motion ?? "plain");
  options.content?.setAttribute(CONTENT_ATTRIBUTE, "");
  return fadeMs;
}

function clearRoot(content: Element | null) {
  const root = document.documentElement;
  root.removeAttribute(ROOT_ATTRIBUTE);
  for (const property of ROOT_PROPERTIES) root.style.removeProperty(property);
  content?.removeAttribute(CONTENT_ATTRIBUTE);
}

/**
 * Applies a layout change without reflowing `content` frame by frame: the change lands once and
 * the old render cross-fades into the new one in place (a view transition, layoutCrossfade.css).
 * Updates arriving before the old snapshot join the run; later ones share one follow-up run.
 */
export function crossfadeLayout(
  update: () => void,
  options: LayoutCrossfadeOptions,
): Promise<void> {
  if (typeof document === "undefined") {
    update();
    return Promise.resolve();
  }
  if (active !== null) {
    const batch: Batch = active.updated
      ? (pending ??= { updates: [], settled: [], options })
      : active;
    if (options.content !== null) {
      batch.options = options;
      if (batch === active) active.mark(options);
    }
    batch.updates.push(update);
    return new Promise((resolve) => batch.settled.push(resolve));
  }
  const slideMs = options.content === null ? 0 : panelAnimationDurationMs();
  if (slideMs <= 0) {
    update();
    return Promise.resolve();
  }
  // Without the API the change also lands at once, and the content fades up from a short dip.
  if (typeof document.startViewTransition !== "function") {
    // No flushSync: this path runs synchronously, possibly inside a React effect.
    const { content } = options;
    const fadeMs = setRootTimings({ content }, slideMs);
    update();
    for (const child of Array.from(content?.children ?? [])) {
      child.animate([{ opacity: FALLBACK_DIP_OPACITY }, { opacity: 1 }], {
        duration: fadeMs,
        easing: "ease-in-out",
      });
    }
    return new Promise((resolve) => {
      window.setTimeout(() => {
        if (active === null) clearRoot(content);
        resolve();
      }, fadeMs);
    });
  }

  let marked: Element | null = null;
  const run: Run = {
    updated: false,
    updates: [update],
    settled: [],
    options,
    mark: (next) => {
      clearRoot(marked);
      marked = next.content;
      setRootTimings(next, slideMs);
    },
  };
  active = run;
  run.mark(options);
  const finished = new Promise<void>((resolve) => run.settled.push(resolve));
  const apply = () => {
    run.updated = true;
    flushSync(() => {
      for (const queued of run.updates) queued();
    });
  };
  const done = () => {
    if (active !== run) return;
    active = null;
    clearRoot(marked);
    for (const settle of run.settled) settle();
    const next = pending;
    pending = null;
    if (next === null) return;
    void crossfadeLayout(() => {
      for (const queued of next.updates) queued();
    }, next.options).then(() => {
      for (const settle of next.settled) settle();
    });
  };
  try {
    document.startViewTransition(apply).finished.then(done, done);
  } catch {
    if (!run.updated) apply();
    done();
  }
  return finished;
}

/**
 * `value`, held back until `crossfadeLayout` shows it: render the layout from the returned value
 * and a change to `value` cross-fades instead of reflowing. Not animated, it is `value` itself.
 * `initial` is what an animated mount shows first, for a panel that mounts already open.
 */
export function useCrossfadedLayout<T>(
  value: T,
  animated: boolean,
  options: (value: T) => LayoutCrossfadeOptions,
  initial: T = value,
): T {
  const [shown, setShown] = useState(animated ? initial : value);
  const requested = useRef(shown);
  if (!animated && shown !== value) setShown(value);
  const resolveOptions = useEffectEvent(options);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a view transition must snapshot the old layout before the new one renders, so the layout state follows `value` inside it.
  useEffect(() => {
    if (!animated) {
      requested.current = value;
      return;
    }
    if (Object.is(requested.current, value)) return;
    requested.current = value;
    void crossfadeLayout(() => setShown(value), resolveOptions(value));
  }, [animated, value]);

  return animated ? shown : value;
}
