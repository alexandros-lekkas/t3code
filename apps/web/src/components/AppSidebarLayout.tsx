import { useAtomValue } from "@effect/atom-react";
import { useGT } from "gt-react";
import * as Schema from "effect/Schema";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useLocation, useRouter, type AnyRouter } from "@tanstack/react-router";

import { moveWorkspaceFocus, workspaceAreaProps } from "../lib/workspaceFocus";
import { isCommandPaletteOpen } from "../commandPaletteBus";
import { isElectron } from "../env";
import {
  releaseThreadUndoShortcut,
  threadUndoClaimsShortcut,
  undoLatestThreadAction,
} from "../hooks/showThreadUndoNotice";
import { getLocalStorageItem, removeLocalStorageItem } from "../hooks/useLocalStorage";
import {
  isRichTextBoldShortcut,
  isSidebarToggleShortcut,
  resolveShortcutCommand,
  shortcutLabelForCommand,
} from "../keybindings";
import { isEditableFocused } from "../lib/editableFocus";
import { isPreviewFocused } from "../lib/previewFocus";
import { isTerminalFocused } from "../lib/terminalFocus";
import { isModelPickerOpen } from "../modelPickerVisibility";
import { selectActiveRightPanel, useRightPanelStore } from "../rightPanelStore";
import { selectThreadTerminalUiState, useTerminalUiStateStore } from "../terminalUiStateStore";
import { cn, isMacPlatform } from "../lib/utils";
import { primaryServerKeybindingsAtom } from "../state/server";
import { useMediaQuery } from "../hooks/useMediaQuery";
import {
  PanelAnimationSuppressionProvider,
  usePanelAnimationSettings,
  usePanelNavigationSuppression,
} from "../panelAnimations";
import { layoutResizeFade } from "../layoutResizeFade";
import { BackgroundThreadAnnouncer } from "./BackgroundThreadAnnouncer";
import { HistorySwipeNavigation } from "./HistorySwipeNavigation";
import { NavigationHistoryButtons } from "./NavigationHistoryControls";
import { PageTitleSlot } from "./WorkspacePageTitle";
import ThreadSidebar from "./Sidebar";
import { SidebarBrandWidthProbe } from "./sidebar/SidebarChrome";
import { NAV_RAIL_WIDTH_PX, SidebarNavRail } from "./sidebar/SidebarNavRail";
import { isAppModalPage } from "./sidebar/mainAppLocation";
import type { SidebarRouteReveal } from "./sidebar/routeReveal";
import {
  clampThreadSidebarWidth,
  resolveInitialThreadSidebarWidth,
  resolveThreadSidebarMaximumWidth,
  resolveThreadSidebarMinimumWidth,
  THREAD_MAIN_CONTENT_MIN_WIDTH,
  THREAD_SIDEBAR_WIDTH_STORAGE_KEY,
} from "./threadSidebarWidth";
import {
  Sidebar,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useMobileSidebarSheetMounted,
  useSidebar,
} from "./ui/sidebar";
import { Tooltip, TooltipPopup, TooltipTrigger } from "./ui/tooltip";
import { appAtomRegistry } from "../rpc/atomRegistry";
import { registerCommands, registerMenuAction } from "../shortcuts/dispatcher";
import { resolveThreadRouteRef } from "../threadRoutes";

const MACOS_TRAFFIC_LIGHTS_LEFT_INSET = "var(--desktop-window-controls-inset, 90px)";

// The list column's default: about a fifth of the window, between 304 and 344px.
const LIST_COLUMN_DEFAULT_MIN_WIDTH = 19 * 16;
const LIST_COLUMN_DEFAULT_MAX_WIDTH = 344;
const LIST_COLUMN_VIEWPORT_SHARE = 0.22;

function defaultListColumnWidth(): number {
  return Math.min(
    LIST_COLUMN_DEFAULT_MAX_WIDTH,
    Math.max(
      LIST_COLUMN_DEFAULT_MIN_WIDTH,
      Math.round(window.innerWidth * LIST_COLUMN_VIEWPORT_SHARE),
    ),
  );
}

// The back/forward pair's width in the titlebar row; nothing without the Navigation API.
const TITLEBAR_HISTORY_WIDTH =
  typeof window !== "undefined" && "navigation" in window
    ? "calc(2 * var(--workspace-titlebar-control-size) + 0.5rem)"
    : "0px";

/**
 * Where the sidebar toggle sits: in the rail's titlebar row, or fixed in the titlebar (without
 * the rail, and after the macOS traffic lights, which overhang the rail's top).
 */
type SidebarTogglePlacement = "rail" | "fixed";

/**
 * The titlebar strip around the rail and the native window controls. With the rail, headers in
 * the main pane measure --workspace-titlebar-content-left from the rail's right edge, where the
 * pane starts once the list column is collapsed.
 */
function resolveTitlebarLayout(input: {
  readonly navRailVisible: boolean;
  readonly macosWindowControlsVisible: boolean;
}): {
  readonly sidebarToggle: SidebarTogglePlacement;
  readonly style: Record<string, string>;
  readonly windowControlsStyle: Record<string, string>;
} {
  const windowControlsStyle: Record<string, string> = input.macosWindowControlsVisible
    ? { "--workspace-controls-left": MACOS_TRAFFIC_LIGHTS_LEFT_INSET }
    : {};
  if (!input.navRailVisible) {
    return {
      sidebarToggle: "fixed",
      style: { "--nav-rail-width": "0px", ...windowControlsStyle },
      windowControlsStyle,
    };
  }
  const railStyle = {
    "--nav-rail-width": `${NAV_RAIL_WIDTH_PX}px`,
    "--sidebar-edge-start": "var(--nav-rail-width)",
  };
  if (input.macosWindowControlsVisible) {
    return {
      sidebarToggle: "fixed",
      style: {
        ...railStyle,
        ...windowControlsStyle,
        "--workspace-titlebar-content-left": `max(var(--workspace-gutter-start), calc(var(--workspace-controls-left) + 1px + var(--workspace-titlebar-control-size) + ${TITLEBAR_HISTORY_WIDTH} + var(--workspace-titlebar-control-gap) - var(--nav-rail-width)))`,
      },
      windowControlsStyle,
    };
  }
  return {
    sidebarToggle: "rail",
    style: {
      ...railStyle,
      "--workspace-titlebar-content-left": `max(var(--workspace-gutter-start), calc(0.5rem + ${TITLEBAR_HISTORY_WIDTH} + var(--workspace-titlebar-control-gap)))`,
    },
    windowControlsStyle,
  };
}

function subscribeToViewportWidth(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function readViewportWidth(): number {
  return window.innerWidth;
}

// Cache the synchronous fullscreen IPC read until subscription.
let windowFullscreenSnapshot: boolean | null = null;

function macosDesktopBridge() {
  if (!isElectron || !isMacPlatform(navigator.platform)) return null;
  return window.desktopBridge ?? null;
}

function subscribeToWindowFullscreen(onChange: () => void): () => void {
  const bridge = macosDesktopBridge();
  if (
    typeof bridge?.getWindowFullscreenState !== "function" ||
    typeof bridge.onWindowFullscreenStateChange !== "function"
  ) {
    return () => {};
  }
  const unsubscribe = bridge.onWindowFullscreenStateChange((fullscreen) => {
    windowFullscreenSnapshot = fullscreen;
    onChange();
  });
  // The window may have changed state between the first render and this subscription.
  windowFullscreenSnapshot = bridge.getWindowFullscreenState();
  return () => {
    unsubscribe();
    windowFullscreenSnapshot = null;
  };
}

function readWindowFullscreen(): boolean {
  if (windowFullscreenSnapshot === null) {
    const getWindowFullscreenState = macosDesktopBridge()?.getWindowFullscreenState;
    windowFullscreenSnapshot =
      typeof getWindowFullscreenState === "function" ? getWindowFullscreenState() : false;
  }
  return windowFullscreenSnapshot;
}

function readInitialThreadSidebarWidth(): number {
  try {
    const stored = getLocalStorageItem(THREAD_SIDEBAR_WIDTH_STORAGE_KEY, Schema.Finite);
    return stored === null ? defaultListColumnWidth() : resolveInitialThreadSidebarWidth(stored);
  } catch (error) {
    console.error("Could not read persisted thread sidebar width.", error);
    return defaultListColumnWidth();
  }
}

function readUsagePageOpen(router: AnyRouter) {
  return router.state.location.pathname === "/usage";
}

function isKeybindingCaptureTarget(event: KeyboardEvent) {
  return event.target instanceof HTMLElement && event.target.closest("[data-keybinding-capture]");
}

function readRoutePanelsOpen(router: AnyRouter) {
  const routeThreadRef = resolveThreadRouteRef(router.state.matches.at(-1)?.params ?? {});
  if (!routeThreadRef) return { terminalOpen: false, previewOpen: false };
  return {
    terminalOpen: selectThreadTerminalUiState(
      useTerminalUiStateStore.getState().terminalUiStateByThreadKey,
      routeThreadRef,
    ).terminalOpen,
    previewOpen:
      selectActiveRightPanel(useRightPanelStore.getState().byThreadKey, routeThreadRef) ===
      "preview",
  };
}

export function registerNavigationHistoryCommands(router: AnyRouter): () => void {
  return registerCommands(
    {
      "navigation.back": (event) => {
        event.preventDefault();
        event.stopPropagation();
        window.history.back();
      },
      "navigation.forward": (event) => {
        event.preventDefault();
        event.stopPropagation();
        window.history.forward();
      },
    },
    {
      when: (event) => !isKeybindingCaptureTarget(event),
      context: () => ({
        ...readRoutePanelsOpen(router),
        usagePageOpen: readUsagePageOpen(router),
      }),
    },
  );
}

// Capture phase, so F6 also leaves widgets that swallow keys, such as the terminal.
function registerWorkspaceFocusCommands(router: AnyRouter): () => void {
  const move = (direction: 1 | -1) => (event: KeyboardEvent) => {
    if (event.isComposing) return false;
    // Inside a dialog the move is refused, but the key is still consumed.
    event.preventDefault();
    event.stopPropagation();
    moveWorkspaceFocus(direction);
  };
  const disposers = [
    registerCommands(
      { "workspace.focusNext": move(1), "workspace.focusPrevious": move(-1) },
      {
        capture: true,
        when: (event) => !isKeybindingCaptureTarget(event),
        context: () => readRoutePanelsOpen(router),
      },
    ),
    // A focused desktop browser forwards the keys; its renderer focus is stale.
    registerMenuAction("workspace.focusNext", () => moveWorkspaceFocus(1, "panel")),
    registerMenuAction("workspace.focusPrevious", () => moveWorkspaceFocus(-1, "panel")),
  ];
  return () => {
    for (const dispose of disposers) dispose();
  };
}

// Escape leaves the pull requests page when no scope (a selection, a dialog,
// a drag) claimed it, so it observes after every other scope.
function registerPullRequestsEscapeCommand(router: AnyRouter): () => void {
  return registerCommands(
    {},
    {
      observe: (event, consumed) => {
        if (consumed || event.repeat || event.isComposing || event.key !== "Escape") return;
        if (router.state.location.pathname !== "/pull-requests") return;
        event.preventDefault();
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) activeElement.blur();
        if (router.state.location.state.__TSR_index !== 0) {
          window.history.back();
          return;
        }
        void router.navigate({ to: "/" });
      },
    },
  );
}

const MODIFIER_KEYS = new Set(["Alt", "Control", "Meta", "Shift"]);

// A held key undoes once. Module state: undoing an archive navigates, and the
// hold must survive whatever that re-renders.
let heldUndoKey: string | null = null;

// Undoes the thread actions in the sidebar's notice. Settings and Usage own
// mod+z while open. Captured so mod+z reaches it before the composer's own
// undo handler consumes the key.
function registerThreadUndoCommands(
  router: AnyRouter,
  readSidebarVisible: () => boolean,
): () => void {
  const threadSidebarShown = () => !isAppModalPage(router.state.location.pathname);
  const unregister = registerCommands(
    {},
    {
      capture: true,
      when: threadSidebarShown,
      onKeyDown: (event) => {
        // Cancel a held key's repeats so they cannot fall through to the
        // editor's own undo, even after the last notice is gone.
        if (event.repeat) {
          if (event.code !== heldUndoKey) return false;
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
        // A modifier tapped mid-hold leaves the held key repeating.
        if (!MODIFIER_KEYS.has(event.key)) heldUndoKey = null;
        const command = resolveShortcutCommand(
          event,
          appAtomRegistry.get(primaryServerKeybindingsAtom),
          {
            context: {
              terminalFocus: isTerminalFocused(),
              previewFocus: isPreviewFocused(),
              ...readRoutePanelsOpen(router),
              // A collapsed sidebar hides the notice, so text fields keep their own undo.
              editableFocus:
                isEditableFocused(event.target) &&
                !(readSidebarVisible() && threadUndoClaimsShortcut()),
              modelPickerOpen: isModelPickerOpen(),
            },
          },
        );
        if (command !== "thread.undo") {
          if (!MODIFIER_KEYS.has(event.key)) releaseThreadUndoShortcut();
          return false;
        }
        if (isCommandPaletteOpen() || isModelPickerOpen()) return false;
        if (!undoLatestThreadAction()) return false;
        heldUndoKey = event.code;
        event.preventDefault();
        event.stopPropagation();
        return true;
      },
    },
  );
  // Pastes from a menu, dictation and drops edit text without a keypress.
  const onInput = () => {
    if (threadSidebarShown()) releaseThreadUndoShortcut();
  };
  window.addEventListener("input", onInput, true);
  return () => {
    unregister();
    window.removeEventListener("input", onInput, true);
  };
}

/** Keyboard and menu commands that live as long as the app shell. */
function registerAppShellCommands(router: AnyRouter, shellElement: Element): () => void {
  // The provider mirrors the visibility it renders onto its wrapper, so the
  // committed state is readable when a key arrives.
  const readSidebarVisible = () =>
    shellElement.closest('[data-slot="sidebar-wrapper"]')?.getAttribute("data-sidebar-state") ===
    "expanded";
  const disposers = [
    registerThreadUndoCommands(router, readSidebarVisible),
    registerNavigationHistoryCommands(router),
    registerWorkspaceFocusCommands(router),
    registerPullRequestsEscapeCommand(router),
    registerMenuAction("open-settings", () => {
      if (!/^\/settings(\/|$)/.test(router.state.location.pathname))
        void router.navigate({ to: "/settings" });
    }),
  ];
  return () => {
    for (const dispose of disposers) dispose();
  };
}

function SidebarControl({
  showSidebar,
  navRailVisible,
  togglePlacement,
}: {
  readonly showSidebar: boolean;
  readonly navRailVisible: boolean;
  readonly togglePlacement: SidebarTogglePlacement;
}) {
  const gt = useGT();
  const router = useRouter();
  const usagePageOpen = useLocation({ select: (location) => location.pathname === "/usage" });
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const { toggleSidebar } = useSidebar();
  const mobileSidebarSheetMounted = useMobileSidebarSheetMounted();
  const shortcutLabel = shortcutLabelForCommand(keybindings, "sidebar.toggle", {
    context: { usagePageOpen },
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- window keydown listener that toggles the sidebar on its shortcut
  useEffect(() => {
    // A hidden sidebar would still save the toggle, so the shortcut does nothing without one.
    if (!showSidebar) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("[data-keybinding-capture]")
      ) {
        return;
      }
      if (
        isRichTextBoldShortcut(event, window.getSelection()) &&
        event.target instanceof HTMLElement &&
        event.target.closest('[data-composer-rich-text="true"]')
      ) {
        // The rich-text composer claims Mod+B only to bold selected text;
        // the toggle stays available everywhere else.
        return;
      }
      if (
        !isSidebarToggleShortcut(event, keybindings, {
          context: {
            terminalFocus: isTerminalFocused(),
            previewFocus: isPreviewFocused(),
            ...readRoutePanelsOpen(router),
            usagePageOpen,
          },
        })
      )
        return;

      event.preventDefault();
      event.stopPropagation();
      toggleSidebar();
    };

    window.addEventListener("keydown", onKeyDown, true);
    const unsubscribe = window.desktopBridge?.onMenuAction((action) => {
      if (action === "sidebar.toggle") toggleSidebar();
    });
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      unsubscribe?.();
    };
  }, [keybindings, router, showSidebar, toggleSidebar, usagePageOpen]);

  // The control lives as long as the shell, so it carries the shell's commands. Created
  // once so re-renders never re-register them.
  const [appShellCommandsRef] = useState(
    () => (node: HTMLDivElement | null) =>
      node === null ? undefined : registerAppShellCommands(router, node),
  );

  return (
    <div
      ref={appShellCommandsRef}
      className={cn(
        // Clear of the main pane's own controls at the titlebar's right end.
        "pointer-events-none fixed top-[var(--workspace-controls-top)] right-40 z-50 flex h-[var(--workspace-topbar-height)] items-center",
        // The rail holds the toggle; only the back/forward pair sits fixed, just after the rail.
        togglePlacement === "fixed"
          ? "left-[var(--workspace-controls-left)] ml-px"
          : "left-[calc(var(--nav-rail-width)+0.5rem)]",
        mobileSidebarSheetMounted && "hidden",
      )}
      data-sidebar-control=""
    >
      {showSidebar && togglePlacement === "fixed" ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <SidebarTrigger
                variant="ghost-muted"
                className="pointer-events-auto"
                aria-label={gt("Toggle main sidebar")}
              />
            }
          />
          <TooltipPopup side="bottom">
            {shortcutLabel
              ? gt("Toggle main sidebar ({shortcut})", { shortcut: shortcutLabel })
              : gt("Toggle main sidebar")}
          </TooltipPopup>
        </Tooltip>
      ) : null}
      {showSidebar ? <NavigationHistoryButtons /> : null}
      {/* The page's leading title, right after the back/forward pair; it never moves when the
          list column toggles. Only with the rail: the sheet layout keeps titles in their pages. */}
      {navRailVisible ? (
        <PageTitleSlot className="ml-[var(--workspace-titlebar-control-gap,0.5rem)] flex h-7 min-w-0 flex-1 items-center text-foreground *:pointer-events-auto *:max-w-full! *:pr-0!" />
      ) : null}
    </div>
  );
}

export function AppSidebarLayout({
  children,
  showSidebar = true,
}: {
  children: ReactNode;
  showSidebar?: boolean;
}) {
  const gt = useGT();
  const sidebarArea = workspaceAreaProps("sidebar", 0, gt("Threads"));
  const [sidebarRouteReveal] = useState<SidebarRouteReveal>(() => ({
    observedKey: null,
    pendingKey: null,
  }));
  const { active: panelAnimationsActive, durationMs: panelAnimationDurationMs } =
    usePanelAnimationSettings();
  const pathname = useLocation({ select: (location) => location.pathname });
  const panelAnimationsSuppressed = usePanelNavigationSuppression(pathname);
  const routePanelAnimationsActive = panelAnimationsActive && !panelAnimationsSuppressed;
  const isMacosDesktop = isElectron && isMacPlatform(navigator.platform);
  const [sidebarWidth, setSidebarWidth] = useState(readInitialThreadSidebarWidth);
  // A clamped drag may not change width, so viewport changes need a separate subscription.
  const viewportWidth = useSyncExternalStore(subscribeToViewportWidth, readViewportWidth);
  const [brandWidth, setBrandWidth] = useState(0);
  // The rail takes its own room; the sidebar width is the list column alone. The sheet layout
  // (the `max-md` breakpoint ui/sidebar.tsx switches on) has no rail.
  const isSheetLayout = useMediaQuery("(max-width: 767px)");
  const navRailVisible = showSidebar && !isSheetLayout;
  const navRailWidth = navRailVisible ? NAV_RAIL_WIDTH_PX : 0;
  const sidebarMinimumWidth = resolveThreadSidebarMinimumWidth(brandWidth);
  const sidebarMaximumWidth = resolveThreadSidebarMaximumWidth(
    viewportWidth - navRailWidth,
    sidebarMinimumWidth,
  );
  const resetSidebarWidth = () => {
    try {
      removeLocalStorageItem(THREAD_SIDEBAR_WIDTH_STORAGE_KEY);
    } catch (error) {
      console.error("Could not clear persisted thread sidebar width.", error);
    }
    setSidebarWidth(defaultListColumnWidth());
  };
  const isWindowFullscreen = useSyncExternalStore(
    subscribeToWindowFullscreen,
    readWindowFullscreen,
  );
  const titlebarLayout = resolveTitlebarLayout({
    navRailVisible,
    macosWindowControlsVisible: isMacosDesktop && !isWindowFullscreen,
  });
  const windowControlsInsetStyle = titlebarLayout.windowControlsStyle as CSSProperties;
  const sidebarProviderStyle = {
    "--sidebar-width": `${clampThreadSidebarWidth(sidebarWidth, sidebarMinimumWidth, sidebarMaximumWidth)}px`,
    "--panel-animation-duration": `${panelAnimationDurationMs}ms`,
    ...titlebarLayout.style,
  } as CSSProperties;

  return (
    <PanelAnimationSuppressionProvider value={panelAnimationsSuppressed}>
      <SidebarProvider
        className="h-dvh! min-h-0!"
        data-panel-animations={routePanelAnimationsActive ? "true" : "false"}
        ref={layoutResizeFade}
        storageKey="chat_thread_sidebar_open"
        style={sidebarProviderStyle}
      >
        {showSidebar ? (
          <>
            <SidebarBrandWidthProbe onWidthChange={setBrandWidth} />
            {navRailVisible ? (
              <SidebarNavRail showSidebarToggle={titlebarLayout.sidebarToggle === "rail"} />
            ) : null}
            <Sidebar
              side="left"
              collapsible="offcanvas"
              data-app-sidebar=""
              {...sidebarArea}
              role="navigation"
              aria-label={gt("Threads")}
              resizable={{
                collapseOnResize: true,
                maxWidth: sidebarMaximumWidth,
                minWidth: sidebarMinimumWidth,
                shouldAcceptWidth: ({ currentWidth, nextWidth, wrapper }) =>
                  nextWidth <= currentWidth ||
                  wrapper.clientWidth - navRailWidth - nextWidth >= THREAD_MAIN_CONTENT_MIN_WIDTH,
                storageKey: THREAD_SIDEBAR_WIDTH_STORAGE_KEY,
                onResize: setSidebarWidth,
              }}
              style={windowControlsInsetStyle}
            >
              <ThreadSidebar routeReveal={sidebarRouteReveal} />
              <SidebarRail onDoubleClick={resetSidebarWidth} />
            </Sidebar>
          </>
        ) : null}
        {children}
        <BackgroundThreadAnnouncer />
        <SidebarControl
          showSidebar={showSidebar}
          navRailVisible={navRailVisible}
          togglePlacement={titlebarLayout.sidebarToggle}
        />
        {isElectron ? <HistorySwipeNavigation /> : null}
      </SidebarProvider>
    </PanelAnimationSuppressionProvider>
  );
}
