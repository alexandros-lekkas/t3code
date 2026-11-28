import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "~/lib/utils";

/**
 * An inline pill for one piece of context (a file, mention, terminal excerpt, pull request,
 * skill…) in running text, in the composer and in sent messages. Metrics are in em so the
 * chip scales with the text around it. Every accent shares a lightness, so only hue carries a
 * kind's identity; a consumer may override `--context-chip-accent` through `style`.
 */
const contextChipVariants = cva(
  "inline-flex h-[1.41em] max-w-full items-center gap-[0.33em] rounded-chip border px-(--context-chip-pad) align-middle font-medium text-(length:--context-chip-size) leading-none [--context-chip-pad:0.5em] [--context-chip-size:0.86em] [--document-icon-stroke:currentColor] [&_svg]:block [&_svg]:size-[1.17em] [&_svg]:shrink-0 [&_svg]:self-center [button&,a&,[data-popup-open]&]:cursor-pointer [button&,a&]:transition-colors [button&,a&]:motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground disabled:cursor-default",
  {
    defaultVariants: { kind: "neutral" },
    variants: {
      kind: {
        neutral: "border-border/70 bg-accent/40 text-foreground",
        image: "[--context-chip-accent:oklch(0.62_0.16_16)]",
        video: "[--context-chip-accent:oklch(0.62_0.16_48)]",
        file: "[--context-chip-accent:oklch(0.62_0.136_237)]",
        mention: "[--context-chip-accent:oklch(0.62_0.11_215)]",
        terminal: "[--context-chip-accent:oklch(0.62_0.134_163)]",
        element: "[--context-chip-accent:oklch(0.62_0.134_70)]",
        "preview-annotation": "[--context-chip-accent:oklch(0.62_0.134_70)]",
        "review-comment": "[--context-chip-accent:oklch(0.62_0.16_292)]",
        "pull-request": "[--context-chip-accent:oklch(0.62_0.16_277)]",
        "pr-open": "[--context-chip-accent:oklch(0.62_0.134_163)]",
        "pr-draft": "[--context-chip-accent:oklch(0.62_0.02_259)]",
        "pr-merged": "[--context-chip-accent:oklch(0.62_0.16_292)]",
        "pr-closed": "[--context-chip-accent:oklch(0.62_0.16_16)]",
        skill: "[--context-chip-accent:oklch(0.62_0.16_322)]",
        model: "[--context-chip-accent:oklch(0.62_0.13_105)]",
        thread: "[--context-chip-accent:oklch(0.62_0.12_190)]",
        environment: "[--context-chip-accent:oklch(0.62_0.11_145)]",
        citation: "[--context-chip-accent:oklch(0.62_0.16_259)]",
        // PDF red reads as the invalid state, so the pill stays neutral and only the icon carries it.
        "doc-pdf":
          "border-border/70 bg-accent/40 text-foreground [--document-icon-stroke:oklch(0.62_0.16_24)]",
        "doc-word": "[--context-chip-accent:oklch(0.62_0.136_248)]",
        "doc-spreadsheet": "[--context-chip-accent:oklch(0.62_0.134_148)]",
        "doc-slides": "[--context-chip-accent:oklch(0.62_0.134_56)]",
        "doc-epub": "[--context-chip-accent:oklch(0.62_0.16_291)]",
      },
      // Colors and the bubble's box live in compoundVariants below so they come after the kind.
      shape: { inline: "", bubble: "" },
      state: { unresolved: "border-dashed", invalid: "" },
    },
    compoundVariants: [
      {
        kind: [
          "image",
          "video",
          "file",
          "mention",
          "terminal",
          "element",
          "preview-annotation",
          "review-comment",
          "pull-request",
          "pr-open",
          "pr-draft",
          "pr-merged",
          "pr-closed",
          "skill",
          "model",
          "thread",
          "environment",
          "citation",
          "doc-word",
          "doc-spreadsheet",
          "doc-slides",
          "doc-epub",
        ],
        // A message bubble whose fill opposes the canvas supplies its own ink.
        className:
          "[--context-chip-border:color-mix(in_oklab,var(--context-chip-accent)_34%,var(--contrast-border))] [--context-chip-border-hover:color-mix(in_oklab,var(--context-chip-accent)_48%,var(--contrast-border))] [--context-chip-foreground:var(--context-chip-message-ink,color-mix(in_oklab,var(--context-chip-accent)_22%,var(--contrast-foreground)))] border-(--context-chip-border) bg-(--context-chip-accent)/11 text-(--context-chip-foreground) [button:enabled&,a&]:hover:border-(--context-chip-border-hover) [button:enabled&,a&]:hover:bg-(--context-chip-accent)/17",
      },
      // State colors win over any kind.
      { state: "unresolved", className: "text-foreground" },
      { state: "invalid", className: "border-destructive/35 bg-destructive/8 text-destructive" },
      // A message-sized card, not a pill; it keeps the kind only in its icon.
      {
        shape: "bubble",
        className:
          "h-auto w-64 gap-2 rounded-2xl border-(--surface-edge,transparent) bg-message px-3 py-2 text-sm leading-normal text-message-foreground",
      },
    ],
  },
);

type ContextChipKind = NonNullable<VariantProps<typeof contextChipVariants>["kind"]>;

interface ContextChipProps extends useRender.ComponentProps<"span"> {
  kind?: ContextChipKind;
  state?: "unresolved" | "invalid";
  shape?: "inline" | "bubble";
}

function ContextChip({ className, kind, state, shape, render, ...props }: ContextChipProps) {
  const defaultProps = {
    className: cn(contextChipVariants({ kind, state, shape }), className),
    "data-slot": "context-chip",
    "data-state": state,
  };
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(defaultProps, props),
    render,
  });
}

/** The chip's text. Every kind truncates at the same width, or the chip's, if narrower. */
function ContextChipLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("block min-w-0 max-w-[20em] self-center truncate leading-tight", className)}
      data-slot="context-chip-label"
      {...props}
    />
  );
}

function ContextChipAction({ className, render, ...props }: useRender.ComponentProps<"button">) {
  const defaultProps = {
    className: cn(
      "ml-[0.17em] inline-flex size-[1.17em] shrink-0 cursor-pointer items-center justify-center rounded-chip-inner text-current transition-colors hover:bg-(--context-chip-accent,var(--color-foreground))/17 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-[0.85em]",
      className,
    ),
    "data-slot": "context-chip-action",
    type: render ? undefined : ("button" as const),
  };
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}

export { ContextChip, ContextChipAction, ContextChipLabel, type ContextChipKind };
