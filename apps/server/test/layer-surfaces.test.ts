/**
 * The clip-layer field ledger (packages/shared/src/layer-surfaces.ts, docs/FEATURES.md "Field ledgers") names, for
 * every layer field, the CLI flag that sets it. The type makes every field appear there; this test keeps the flags
 * honest: each one must be in the `reelsaw clip-layers` usage line, so a field added to the schema reaches the CLI
 * (or says it is set through `--set` only) instead of being found missing later.
 * Run: node --import tsx --test test/layer-surfaces.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ASSET_LAYER_SURFACES, AUDIO_LAYER_SURFACES, TEXT_LAYER_SURFACES } from "@reelsaw/shared";

const cli = readFileSync(new URL("../src/cli.ts", import.meta.url), "utf8");
const usage = cli.split("\n").find((line) => line.includes("usage: reelsaw clip-layers")) ?? "";

describe("clip-layer field ledger", () => {
  it("finds the clip-layers usage line", () => assert.ok(usage, "no `usage: reelsaw clip-layers` line in src/cli.ts"));

  for (const [kind, ledger] of Object.entries({ asset: ASSET_LAYER_SURFACES, text: TEXT_LAYER_SURFACES, audio: AUDIO_LAYER_SURFACES })) {
    it(`every ${kind} layer flag is a clip-layers flag`, () => {
      for (const [field, s] of Object.entries(ledger)) {
        if (s.cli === "implicit" || s.cli === "--set") continue;
        assert.match(usage, new RegExp(`${s.cli}(?![\\w-])`), `${kind}.${field}: ${s.cli} is not in the clip-layers usage line`);
      }
    });

    it(`every ${kind} preview difference says why`, () => {
      for (const [field, s] of Object.entries(ledger)) {
        if (s.preview !== "same") assert.ok(s.preview.length > "differs: ".length + 10, `${kind}.${field}: say how the preview differs`);
      }
    });
  }
});
