import { useAtomValue } from "@effect/atom-react";
import { useGT } from "gt-react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { shortcutLabelForCommand } from "../keybindings";
import {
  navigateHistory,
  useCanNavigateHistory,
  type HistoryDirection,
} from "../navigationHistory";
import { primaryServerKeybindingsAtom } from "../state/server";
import { Button } from "./ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "./ui/tooltip";

/**
 * Back and forward through the app's pages, after the sidebar toggle in the titlebar. Hidden in
 * the sheet layout, and in browsers without the Navigation API, which says whether there is
 * anywhere to go.
 */
export function NavigationHistoryButtons() {
  if (typeof window === "undefined" || !("navigation" in window)) return null;
  return (
    <div className="ml-1 hidden items-center gap-1 md:flex" data-navigation-history-controls="">
      <HistoryButton direction="back" />
      <HistoryButton direction="forward" />
    </div>
  );
}

function HistoryButton({ direction }: { direction: HistoryDirection }) {
  const gt = useGT();
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const enabled = useCanNavigateHistory(direction);
  const label = direction === "back" ? gt("Go back") : gt("Go forward");
  const shortcut = shortcutLabelForCommand(
    keybindings,
    direction === "back" ? "navigation.back" : "navigation.forward",
  );
  const Icon = direction === "back" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <Tooltip>
      {/* The span keeps the tooltip on a disabled button. */}
      <TooltipTrigger
        render={<span className="pointer-events-auto flex shrink-0 [-webkit-app-region:no-drag]" />}
      >
        <Button
          aria-label={label}
          disabled={!enabled}
          onClick={() => navigateHistory(direction)}
          // Chrome, like a native toolbar button: focus stays where it was.
          onPointerDown={(event) => event.preventDefault()}
          size="icon-sm"
          variant="ghost-muted"
        >
          <Icon className="size-4.5" />
        </Button>
      </TooltipTrigger>
      <TooltipPopup side="bottom">
        {label}
        {shortcut ? ` (${shortcut})` : ""}
      </TooltipPopup>
    </Tooltip>
  );
}
