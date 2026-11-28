import { useEnvironmentIdentificationMode } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import {
  resolveEnvironmentIdentificationPillLabel,
  useEnvironmentStageLabel,
} from "../SidebarStageBackdrop";

/**
 * Names the running channel (Dev, Nightly) in small muted type. The sidebar has no header
 * artwork, so every identification mode but "none" shows it: at the foot of the rail, or in the
 * sheet's header where there is no rail.
 */
export function EnvironmentIdentificationPill({ className }: { className?: string }) {
  const stageLabel = useEnvironmentStageLabel();
  const mode = useEnvironmentIdentificationMode();
  const label =
    mode === "none"
      ? null
      : resolveEnvironmentIdentificationPillLabel(
          mode === "nightly-artwork" ? "nightly" : mode === "dev-artwork" ? "dev" : stageLabel,
        );
  if (label === null) return null;
  return (
    <span
      data-environment-identification="pill"
      className={cn(
        "max-w-full truncate text-3xs font-medium text-sidebar-muted-foreground/70 select-none",
        className,
      )}
    >
      {label}
    </span>
  );
}
