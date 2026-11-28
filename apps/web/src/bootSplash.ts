// Clears the index.html boot splash (#boot-shell, beside #root) once the app has painted.
// The exit runs on rAF, and a renderer can stop producing frames at any point (hidden or
// occluded window, throttled webview), so every wait here is bounded by a timer and a
// deadline removes the splash regardless: it can never stay painted over the live app.

import { useEffect } from "react";

interface BootSplashPixels {
  /** Runs the exit dissolve over about durationMs; resolves after its last tick. */
  dissolve(durationMs: number): Promise<unknown>;
  /** Stops the mosaic's rAF loop and resize listener for good. */
  stop(): void;
}

declare global {
  interface Window {
    bootSplashPixels?: BootSplashPixels;
  }
}

const DISSOLVE_MS = 1000;
const FADE_MS = 200;
/** Slack past an animation's own length before the exit stops waiting on it. */
const SLACK_MS = 400;
/** Waits on frames (rAF) give up after this, so a stalled renderer can't hold the exit. */
const FRAME_WAIT_MS = 120;
// The exit starts once the main thread has gone QUIET_MS without a long task, or after
// MAX_WAIT_MS regardless.
const QUIET_MS = 250;
const MAX_WAIT_MS = 1500;
// Ceiling from the first commit to the splash leaving the DOM, on a timer that doesn't
// depend on frames: two frame waits, the quiet wait, the dissolve, the fallback fade, slack.
const DEADLINE_MS = 2 * FRAME_WAIT_MS + MAX_WAIT_MS + DISSOLVE_MS + FADE_MS + 3 * SLACK_MS;

let started = false;
let finished = false;
let deadline: ReturnType<typeof setTimeout> | undefined;

/** Resolves true when `promise` settles within `ms`, false when the wait runs out first. */
function settlesWithin(promise: Promise<unknown>, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms);
    const settled = () => {
      clearTimeout(timer);
      resolve(true);
    };
    promise.then(settled, settled);
  });
}

const nextFrame = () =>
  settlesWithin(
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    FRAME_WAIT_MS,
  );

// Resolves after QUIET_MS with no long task. Without the Long Tasks API (Safari), it falls
// back to the next idle period.
function quietMainThread(): Promise<void> {
  return new Promise((resolve) => {
    const supported = PerformanceObserver.supportedEntryTypes?.includes("longtask") ?? false;
    if (!supported) {
      if ("requestIdleCallback" in window) {
        requestIdleCallback(() => resolve(), { timeout: QUIET_MS });
      } else setTimeout(resolve, QUIET_MS);
      return;
    }
    let quietTimer = setTimeout(finish, QUIET_MS);
    const capTimer = setTimeout(finish, MAX_WAIT_MS);
    const observer = new PerformanceObserver(() => {
      clearTimeout(quietTimer);
      quietTimer = setTimeout(finish, QUIET_MS);
    });
    observer.observe({ type: "longtask" });
    function finish() {
      clearTimeout(quietTimer);
      clearTimeout(capTimer);
      observer.disconnect();
      resolve();
    }
  });
}

// The boot error (lib/bootError.ts) fills the shell and is then the app's only UI.
const showsBootError = (shell: HTMLElement) => shell.querySelector(":scope > #boot-error") !== null;

function onVisibilityChange() {
  if (document.hidden) removeBootSplash();
}

/** Takes the splash out of the DOM now and stops its canvas loop. Safe to call repeatedly. */
function removeBootSplash(): void {
  if (finished) return;
  const shell = document.getElementById("boot-shell");
  if (shell && showsBootError(shell)) return;
  finished = true;
  clearTimeout(deadline);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.bootSplashPixels?.stop();
  shell?.remove();
}

async function fadeOut(shell: HTMLElement): Promise<void> {
  const fade = shell.animate(
    { opacity: [getComputedStyle(shell).opacity, "0"] },
    { duration: FADE_MS, easing: "ease-out", fill: "forwards" },
  );
  // The Web Animations timeline also stalls with frames, so don't wait on it alone.
  await settlesWithin(fade.finished, FADE_MS + SLACK_MS);
}

// Nobody is watching a hidden page, and its frames may not run: leave at once.
const leavesAtOnce = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden;

/** Runs once after the app's first commit. */
async function dismissBootSplash(): Promise<void> {
  if (started) return;
  started = true;
  const shell = document.getElementById("boot-shell");
  if (!shell || showsBootError(shell)) return;
  // From here the live app owns input; the splash is paint only, and only for a bounded time.
  shell.style.pointerEvents = "none";
  shell.setAttribute("aria-hidden", "true");
  deadline = setTimeout(removeBootSplash, DEADLINE_MS);
  document.addEventListener("visibilitychange", onVisibilityChange);
  if (leavesAtOnce()) return removeBootSplash();

  // Let the app's first frame paint underneath, then let mount work (effects, first data
  // renders) finish so no long task lands inside the 1s exit and stalls its ticks.
  await nextFrame();
  await nextFrame();
  await quietMainThread();
  if (finished) return;
  if (leavesAtOnce()) return removeBootSplash();

  const pixels = window.bootSplashPixels;
  if (pixels) {
    const dissolved = await settlesWithin(pixels.dissolve(DISSOLVE_MS), DISSOLVE_MS + SLACK_MS);
    // A dissolve that stalled part way still has blocks up: fade those out.
    if (!dissolved && !finished) await fadeOut(shell);
  } else {
    await fadeOut(shell);
  }
  removeBootSplash();
}

let handoffHolders = 0;

// Releasing the last hold (a real unmount, not StrictMode's immediate remount) removes the
// splash.
function holdBootSplashHandoff(): () => void {
  handoffHolders++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    handoffHolders--;
    setTimeout(() => {
      if (handoffHolders === 0) removeBootSplash();
    }, 0);
  };
}

/**
 * Mounted beside the app root: starts the boot splash hand-off after the first commit, and
 * removes the splash outright if it unmounts first.
 */
export function BootSplashHandoff() {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the index.html splash (DOM outside React) to the app after the first commit
  useEffect(() => {
    const release = holdBootSplashHandoff();
    void dismissBootSplash();
    return release;
  }, []);
  return null;
}
