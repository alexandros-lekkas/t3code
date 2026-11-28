import { useState } from "react";

import "./pixelButton.sprites.css";
import "./pixelButton.css";

/** The pixel button's ramps (pixelButton.css): the accent brand, the red stop, the flat idle grey. */
type PixelTone = "brand" | "danger" | "idle";

// pixelButton.css pauses the working sweep on html[data-document-hidden], so a hidden
// window repaints nothing.
if (typeof document !== "undefined") {
  const sync = () => {
    if (document.hidden) document.documentElement.dataset.documentHidden = "true";
    else delete document.documentElement.dataset.documentHidden;
  };
  document.addEventListener("visibilitychange", sync);
  sync();
}

/**
 * Plays a `.pixel-button`'s tone change: the old tone steps out over the new one (300ms)
 * and the layer removes itself. A change that lands mid-exit restarts from the tone last
 * seen at rest. The first render shows its tone at once.
 */
export function PixelToneGhost({ tone }: { tone: PixelTone }) {
  const [seenTone, setSeenTone] = useState(tone);
  const [ghost, setGhost] = useState<{ from: PixelTone; run: number } | null>(null);
  if (seenTone !== tone) {
    setSeenTone(tone);
    const from = ghost?.from ?? seenTone;
    setGhost(from === tone ? null : { from, run: (ghost?.run ?? 0) + 1 });
  }
  if (!ghost) return null;
  return (
    <span
      key={ghost.run}
      aria-hidden="true"
      // oxlint-disable-next-line shadcn/no-unknown-classes -- pixelButton.css, imported above, declares it
      className="pixel-button-ghost"
      data-tone-from={ghost.from}
      onAnimationEnd={() => setGhost(null)}
    />
  );
}
