import { describe, expect, it, vi } from "vite-plus/test";

import { fakeTimers } from "../../test/render";
import { crossfadeLayout } from "./layoutCrossfade";

/** A shell with panel animations on and the page element a panel squeezes. */
function mountAnimatedShell() {
  const shell = document.createElement("div");
  shell.dataset.panelAnimations = "true";
  shell.style.setProperty("--panel-animation-duration", "40ms");
  const content = document.createElement("main");
  content.append(document.createElement("section"));
  shell.append(content);
  document.body.append(shell);
  return { content, [Symbol.dispose]: () => shell.remove() };
}

const root = document.documentElement;

describe("crossfadeLayout", () => {
  it("applies the update at once when nothing may animate", () => {
    const applied: string[] = [];
    void crossfadeLayout(() => applied.push("no shell"), { content: document.body });

    using shell = mountAnimatedShell();
    void crossfadeLayout(() => applied.push("no content"), { content: null });
    using _reducedMotion = vi
      .spyOn(window, "matchMedia")
      .mockReturnValue({ matches: true } as MediaQueryList);
    void crossfadeLayout(() => applied.push("reduced motion"), { content: shell.content });

    expect(applied).toEqual(["no shell", "no content", "reduced motion"]);
    expect(root.hasAttribute("data-layout-crossfade")).toBe(false);
  });

  it("joins updates into the run that has not snapshotted yet and queues later ones into one more", async () => {
    using shell = mountAnimatedShell();
    const { content } = shell;
    const applied: string[] = [];
    const marks: Array<string | null> = [];
    const later: Array<Promise<void>> = [];

    const first = crossfadeLayout(
      () => {
        applied.push("first");
        marks.push(root.getAttribute("data-layout-crossfade"));
        // The new layout is in the DOM from here on, so these wait for a run of their own.
        later.push(
          crossfadeLayout(() => applied.push("third"), { content, motion: "panel-enter" }),
          crossfadeLayout(
            () => {
              applied.push("fourth");
              marks.push(root.getAttribute("data-layout-crossfade"));
            },
            { content },
          ),
        );
      },
      { content, motion: "sidebar-enter" },
    );
    const joined = crossfadeLayout(() => applied.push("second"), {
      content,
      motion: "sidebar-exit",
    });

    // Nothing lands before the old snapshot, and the run is marked for the last update to join.
    expect(applied).toEqual([]);
    expect(root.getAttribute("data-layout-crossfade")).toBe("sidebar-exit");
    expect(content.hasAttribute("data-layout-crossfade-content")).toBe(true);

    await Promise.all([first, joined]);
    expect(applied).toEqual(["first", "second"]);

    await Promise.all(later);
    expect(applied).toEqual(["first", "second", "third", "fourth"]);
    expect(marks).toEqual(["sidebar-exit", "plain"]);
    expect(root.hasAttribute("data-layout-crossfade")).toBe(false);
    expect(root.style.getPropertyValue("--layout-crossfade-duration")).toBe("");
    expect(content.hasAttribute("data-layout-crossfade-content")).toBe(false);
  });

  it("lands at once and dips the content where view transitions are missing", () => {
    using _timers = fakeTimers();
    using shell = mountAnimatedShell();
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
      configurable: true,
    });
    using _api = {
      [Symbol.dispose]: () => Reflect.deleteProperty(document, "startViewTransition"),
    };
    let applied = false;

    void crossfadeLayout(
      () => {
        applied = true;
      },
      { content: shell.content, motion: "sidebar-enter" },
    );

    expect(applied).toBe(true);
    // The marks stay for the dip so the panel's width still snaps instead of easing.
    expect(root.getAttribute("data-layout-crossfade")).toBe("plain");
    expect(shell.content.firstElementChild?.getAnimations()).toHaveLength(1);
    vi.advanceTimersByTime(30);
    expect(root.hasAttribute("data-layout-crossfade")).toBe(false);
  });
});
