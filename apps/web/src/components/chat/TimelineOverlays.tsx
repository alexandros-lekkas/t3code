import { T, useGT } from "gt-react";
import { ArrowDownIcon, PaperclipIcon } from "lucide-react";

import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";

export function WorkspaceFileDropOverlay() {
  return (
    <div
      className="pointer-events-none absolute inset-2 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-primary/60 bg-primary/[0.035]"
      data-chat-workspace-drop-overlay="true"
    >
      <div
        role="status"
        className="flex items-center gap-2 rounded-full border border-primary/25 bg-background/95 px-4 py-2.5 text-sm font-medium text-foreground shadow-lg"
      >
        <PaperclipIcon className="size-4 text-primary" aria-hidden="true" />
        <T>Drop files to attach</T>
      </div>
    </div>
  );
}

/**
 * Sits `bottom` pixels up, clear of the composer and its attached banners. The summary names
 * what waits at the end of the timeline, which is out of view while it shows.
 */
export function ScrollToEndButton(props: {
  readonly bottom: number;
  readonly summary: string | null;
  readonly onScrollToEnd: () => void;
}) {
  const gt = useGT();
  const label = gt("Scroll to end");
  return (
    <div
      className="chat-scroll-to-bottom pointer-events-none absolute z-30 flex justify-center py-2"
      style={{ bottom: props.bottom }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            // A round floating control, not a text button: its geometry is its own.
            <button
              type="button"
              aria-label={props.summary === null ? label : `${label} · ${props.summary}`}
              data-scroll-to-end="true"
              onPointerDown={(event) => event.preventDefault()}
              onClick={props.onScrollToEnd}
              className="corner-glow pointer-events-auto relative inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-(--surface-edge,rgb(255_255_255/4%)) bg-message text-message-foreground shadow-(--surface-halo,none) transition-colors duration-200 ease-out [--corner-glow:6%] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 motion-reduce:transition-none"
            />
          }
        >
          <ArrowDownIcon aria-hidden className="size-4" />
          {props.summary === null ? null : (
            <span
              aria-hidden
              className="absolute top-0.5 right-0.5 size-2 rounded-full bg-primary ring-2 ring-background"
            />
          )}
        </TooltipTrigger>
        <TooltipPopup side="top">
          {label}
          {props.summary === null ? null : (
            <span className="text-muted-foreground">
              <span aria-hidden> · </span>
              {props.summary}
            </span>
          )}
        </TooltipPopup>
      </Tooltip>
    </div>
  );
}
