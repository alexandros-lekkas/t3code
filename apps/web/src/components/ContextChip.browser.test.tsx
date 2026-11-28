import { FileIcon } from "lucide-react";
import { describe, expect, it } from "vite-plus/test";

import "~/index.css";
import { render } from "../../test/render";
import { ContextChip, ContextChipLabel } from "./ContextChip";

describe("ContextChip", () => {
  it("is a pill a step smaller than the sentence, centred on its line without growing it", async () => {
    await using screen = await render(
      <p className="w-[60ch] text-sm leading-relaxed">
        Open the{" "}
        <ContextChip kind="mention" render={<button type="button" />}>
          <FileIcon />
          <ContextChipLabel>src/Typography.tsx</ContextChipLabel>
        </ContextChip>{" "}
        file
      </p>,
    );
    const paragraph = screen.container.querySelector("p")!;
    const chip = screen.container.querySelector<HTMLElement>('[data-slot="context-chip"]')!;
    const sentenceSize = Number.parseFloat(getComputedStyle(paragraph).fontSize);
    const chipSize = Number.parseFloat(getComputedStyle(chip).fontSize);
    const chipBox = chip.getBoundingClientRect();
    const lineBox = paragraph.getBoundingClientRect();

    expect(chipSize).toBeCloseTo(sentenceSize * 0.86, 1);
    expect(chipBox.height).toBeCloseTo(chipSize * 1.41, 0);
    expect(getComputedStyle(chip).borderTopWidth).toBe("1px");
    expect(
      Math.abs(chipBox.top + chipBox.height / 2 - (lineBox.top + lineBox.height / 2)),
    ).toBeLessThanOrEqual(2);
    expect(paragraph.getBoundingClientRect().height).toBeCloseTo(
      Number.parseFloat(getComputedStyle(paragraph).lineHeight),
      0,
    );
  });
});
