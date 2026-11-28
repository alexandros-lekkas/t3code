/**
 * The navigation rail: a narrow icon column at the window's left edge, beside the thread list.
 * Threads, pull requests and issues lead from the top; search, usage, settings and updates sit
 * at the bottom. It stays put while the list collapses. The mobile sheet has no rail; its footer
 * carries the same entries (SidebarChromeFooter).
 */
import { useAtomValue } from "@effect/atom-react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useGT } from "gt-react";
import {
  ChartNoAxesColumnIcon,
  HammerIcon,
  PanelLeftCloseIcon,
  PanelLeftIcon,
  SearchIcon,
  SettingsIcon,
} from "lucide-react";
import type { ReactElement } from "react";

import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { openCommandPalette } from "../../commandPaletteBus";
import { isElectron } from "../../env";
import { shortcutLabelForCommand } from "../../keybindings";
import { cn } from "../../lib/utils";
import { useIssuesSupported, usePullRequestsSupported } from "../../state/environments";
import { primaryServerKeybindingsAtom } from "../../state/server";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import { IssueGlyph } from "../issue/issuePresentation";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { useSidebar, useSidebarVisibility } from "../ui/sidebar";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import {
  isAppModalPage,
  isSidebarUtilityPage,
  useCloseAppModal,
  useNavigateToMainApp,
} from "./mainAppLocation";
import { EnvironmentIdentificationPill } from "./EnvironmentIdentificationPill";
import { SidebarUpdatePill } from "./SidebarUpdatePill";

/** Rail width in px, the same on every platform: the macOS traffic lights overhang it. */
export const NAV_RAIL_WIDTH_PX = 57;

const RAIL_BUTTON_CLASS =
  "relative flex size-[42px] shrink-0 cursor-pointer items-center justify-center rounded-tile outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-4.5 [&_svg]:shrink-0";

function railButtonTone(active: boolean) {
  // The selected button carries a quieter version of the selected card's top-left light.
  return active
    ? "state-selected corner-glow [--corner-glow-border:0px] [--corner-glow:2%] [--corner-glow-top:1.5%] [--corner-wash:0%]"
    : "text-sidebar-muted-foreground state-hover";
}

// The sidebar toggle is chrome, not a destination: hover only lifts the icon. A hover fill would
// match the selected button's fill on the dark rail and read as a second selected button.
const RAIL_TOGGLE_TONE =
  "text-sidebar-muted-foreground transition-colors duration-(--motion-duration-fast) ease-standard hover:text-sidebar-foreground motion-reduce:transition-none";

function RailTooltip(props: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={props.children} />
      <TooltipPopup side="right">{props.label}</TooltipPopup>
    </Tooltip>
  );
}

function withShortcut(label: string, shortcut: string | null | undefined) {
  return shortcut ? `${label} (${shortcut})` : label;
}

export function SidebarNavRail({
  showSidebarToggle = true,
}: {
  /** False where the toggle sits fixed after the macOS traffic lights instead. */
  showSidebarToggle?: boolean;
}) {
  const gt = useGT();
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const { open, setOpen, toggleSidebar } = useSidebar();
  const sidebarVisible = useSidebarVisibility();
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const closeAppModal = useCloseAppModal();
  const pathname = useLocation({ select: (location) => location.pathname });
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const onModalPage = isAppModalPage(pathname);
  const onUtilityPage = isSidebarUtilityPage(pathname);
  const onSettings = pathname === "/settings" || pathname.startsWith("/settings/");
  const onUsage = pathname === "/usage";
  const onPullRequests = pathname === "/pull-requests";
  const onIssues = pathname === "/issues";
  const onThreads = !onModalPage && !onUtilityPage;
  const toggleShortcut = shortcutLabelForCommand(keybindings, "sidebar.toggle", {
    context: { usagePageOpen: onUsage },
  });
  const searchShortcut = shortcutLabelForCommand(keybindings, "commandPalette.toggle");

  const showThreads = () => {
    if (onModalPage) void closeAppModal();
    else if (onUtilityPage) void navigateToMainApp();
    if (!open) setOpen(true);
  };

  return (
    <nav
      aria-label={gt("Sidebar")}
      // Shares the sidebar's palette scope, with its own muted and selected tones.
      data-app-sidebar=""
      data-nav-rail=""
      className="relative z-20 hidden h-full w-(--nav-rail-width) shrink-0 flex-col items-center bg-nav-rail pb-2 text-sidebar-foreground md:flex"
    >
      {/* The titlebar row. It holds the sidebar toggle, sized and centred like the buttons below.
          Where the macOS traffic lights own the row, it stays a drag strip under them and the
          toggle sits fixed just after them (AppSidebarLayout's SidebarControl). */}
      <div
        className={cn(
          "flex h-[var(--workspace-topbar-height)] w-full shrink-0 items-center justify-center",
          isElectron && "drag-region",
        )}
      >
        {showSidebarToggle ? (
          <RailTooltip
            label={
              toggleShortcut
                ? gt("Toggle main sidebar ({shortcut})", { shortcut: toggleShortcut })
                : gt("Toggle main sidebar")
            }
          >
            <button
              type="button"
              aria-label={gt("Toggle main sidebar")}
              aria-pressed={sidebarVisible}
              data-sidebar="trigger"
              onClick={toggleSidebar}
              // Chrome, like a native toolbar button: focus stays where it was.
              onPointerDown={(event) => event.preventDefault()}
              className={cn(RAIL_BUTTON_CLASS, RAIL_TOGGLE_TONE, "[-webkit-app-region:no-drag]")}
            >
              {sidebarVisible ? <PanelLeftCloseIcon /> : <PanelLeftIcon />}
            </button>
          </RailTooltip>
        ) : null}
      </div>
      <div className="mt-px flex flex-col items-center gap-1">
        {/* Reserved: a future Chats mode icon leads the modes here, above Threads. The empty
            slot keeps Threads where it will sit once that icon exists. */}
        <span aria-hidden data-nav-rail-slot="chats" className="size-[42px] shrink-0" />
        <RailTooltip label={gt("Threads")}>
          <button
            type="button"
            aria-label={gt("Threads")}
            aria-current={onThreads ? "page" : undefined}
            // A click never parks focus on the button, so no ring lingers after it.
            onMouseDown={(event) => event.preventDefault()}
            onClick={showThreads}
            className={cn(RAIL_BUTTON_CLASS, railButtonTone(onThreads))}
          >
            <HammerIcon aria-hidden />
          </button>
        </RailTooltip>
        {pullRequestsSupported ? (
          <RailTooltip label={gt("Pull requests")}>
            <button
              type="button"
              aria-label={gt("Pull requests")}
              aria-current={onPullRequests ? "page" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                void navigate({ to: "/pull-requests", search: readPullRequestListPreferences() })
              }
              className={cn(RAIL_BUTTON_CLASS, railButtonTone(onPullRequests))}
            >
              <PullRequestGlyph.pullRequest aria-hidden />
            </button>
          </RailTooltip>
        ) : null}
        {issuesSupported ? (
          <RailTooltip label={gt("Issues", { $context: "sidebar link to the list of issues" })}>
            <button
              type="button"
              aria-label={gt("Issues", { $context: "sidebar link to the list of issues" })}
              aria-current={onIssues ? "page" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void navigate({ to: "/issues", search: readIssueListPreferences() })}
              className={cn(RAIL_BUTTON_CLASS, railButtonTone(onIssues))}
            >
              <IssueGlyph.issue aria-hidden />
            </button>
          </RailTooltip>
        ) : null}
      </div>
      <div className="flex-1" />
      <div className="flex flex-col items-center gap-1">
        <RailTooltip label={withShortcut(gt("Search"), searchShortcut)}>
          <button
            type="button"
            aria-label={gt("Search")}
            aria-haspopup="dialog"
            onClick={() => openCommandPalette()}
            className={cn(RAIL_BUTTON_CLASS, railButtonTone(false))}
          >
            <SearchIcon aria-hidden />
          </button>
        </RailTooltip>
        <RailTooltip label={gt("Usage")}>
          <button
            type="button"
            aria-label={gt("Usage")}
            aria-current={onUsage ? "page" : undefined}
            onClick={() => void navigate({ to: "/usage" })}
            className={cn(RAIL_BUTTON_CLASS, railButtonTone(onUsage))}
          >
            <ChartNoAxesColumnIcon aria-hidden />
          </button>
        </RailTooltip>
        <RailTooltip label={gt("Settings")}>
          <button
            type="button"
            aria-label={gt("Settings")}
            aria-current={onSettings ? "page" : undefined}
            onClick={() => void navigate({ to: "/settings" })}
            className={cn(RAIL_BUTTON_CLASS, railButtonTone(onSettings))}
          >
            <SettingsIcon aria-hidden />
          </button>
        </RailTooltip>
        {/* A running update's capsule sizes itself to this narrow column (its container query). */}
        <ul className="flex w-[42px] flex-col items-stretch empty:hidden [&>li]:ml-0 [&>li]:flex [&>li]:justify-center">
          <SidebarUpdatePill variant="rail" />
        </ul>
        <EnvironmentIdentificationPill className="mt-0.5" />
      </div>
    </nav>
  );
}
