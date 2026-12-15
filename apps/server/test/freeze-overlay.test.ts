/**
 * Freeze layers (docs/specs/freeze.md): the body holds the frame it had when a freeze window opens, the
 * banner plays over it, and the body continues where it stopped — the window's content is delayed, never
 * dropped. Pure piece-plan and graph-shape checks; no media files needed.
 * Run: node --import tsx --test test/freeze-overlay.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { freezePieces, jumpCutGraph, HOLD_SRC_SEC } from "../src/pipeline/render.js";

const piece = (start: number, end: number, holdSec?: number) => ({ start, end, ...(holdSec ? { holdSec } : {}) });

/** Every kept second the plan shows, in order (holds expand to their length). */
const spans = (pieces: Array<{ start: number; end: number; holdSec?: number }>): string[] =>
  pieces.flatMap((pc) => (pc.holdSec ? [`hold@${pc.start.toFixed(2)}x${pc.holdSec.toFixed(2)}`] : [`${pc.start.toFixed(2)}-${pc.end.toFixed(2)}`]));

describe("freezePieces", () => {
  it("holds mid-piece: the window's content follows the hold, nothing is dropped", () => {
    const { pieces, holds } = freezePieces([piece(0, 10)], [{ start: 4, end: 6 }], null);
    assert.deepEqual(spans(pieces), ["0.00-4.00", `hold@4.00x2.00`, "4.00-6.00", "6.00-10.00"]);
    assert.deepEqual(holds, [{ at: 4, end: 6, sec: 2 }]);
    // output length = the body plus the hold
    const len = pieces.reduce((n, pc) => n + (pc.holdSec ?? pc.end - pc.start), 0);
    assert.equal(len, 12);
  });

  it("splits at layout boundaries inside the window and keeps every fragment", () => {
    const { pieces, holds } = freezePieces([piece(0, 3), piece(3, 6), piece(6, 10)], [{ start: 2.5, end: 6.5 }], null);
    assert.deepEqual(spans(pieces), ["0.00-2.50", `hold@2.50x4.00`, "2.50-3.00", "3.00-6.00", "6.00-6.50", "6.50-10.00"]);
    assert.equal(holds[0]?.sec, 4);
    const kept = pieces.filter((pc) => !pc.holdSec).reduce((n, pc) => n + pc.end - pc.start, 0);
    assert.equal(kept, 10);
  });

  it("a window opening inside a cut stops at the next kept piece and holds there", () => {
    // keep = [0, 2) ∪ [5, 10): a window at [3, 7) opens on the frame at 5
    const { pieces, holds } = freezePieces([piece(0, 2), piece(5, 10)], [{ start: 3, end: 7 }], null);
    assert.deepEqual(spans(pieces), ["0.00-2.00", `hold@5.00x2.00`, "5.00-7.00", "7.00-10.00"]);
    assert.deepEqual(holds, [{ at: 5, end: 7, sec: 2 }]);
  });

  it("a window shorter than the hold minimum renders as an ordinary overlay, not a freeze", () => {
    const { pieces, holds } = freezePieces([piece(0, 10)], [{ start: 4, end: 4.15 }], null);
    assert.deepEqual(pieces, [piece(0, 10)]);
    assert.deepEqual(holds, []);
  });

  it("a window inside the cold open's span is skipped", () => {
    const teaser = { start: 0, end: 3 };
    const { pieces, holds } = freezePieces(
      [piece(0, 10)],
      [
        { start: 1, end: 4 },
        { start: 5, end: 7 },
      ],
      teaser,
    );
    assert.equal(holds.length, 1);
    assert.deepEqual(holds, [{ at: 5, end: 7, sec: 2 }]);
    assert.ok(!pieces.some((pc) => pc.holdSec && pc.start < 3));
  });

  it("overlapping windows merge into one hold through mergeRanges upstream; two sequential holds shift the second", () => {
    const { pieces, holds } = freezePieces(
      [piece(0, 10)],
      [
        { start: 1, end: 3 },
        { start: 6, end: 8 },
      ],
      null,
    );
    assert.deepEqual(spans(pieces), ["0.00-1.00", `hold@1.00x2.00`, "1.00-3.00", "3.00-6.00", `hold@6.00x2.00`, "6.00-8.00", "8.00-10.00"]);
    assert.equal(holds.length, 2);
    const len = pieces.reduce((n, pc) => n + (pc.holdSec ?? pc.end - pc.start), 0);
    assert.equal(len, 14);
  });

  it("a window past the body's end does nothing", () => {
    const { pieces, holds } = freezePieces([piece(0, 10)], [{ start: 10, end: 14 }], null);
    assert.deepEqual(pieces, [piece(0, 10)]);
    assert.deepEqual(holds, []);
  });
});

describe("jumpCutGraph with a hold piece", () => {
  const chainOf = () => "null";
  it("holds one cloned frame for the window and plays silence of the same length", () => {
    const graph = jumpCutGraph([piece(0, 4), piece(4, 4 + HOLD_SRC_SEC, 2), piece(4, 10)], 10, ["[0:v]", "[0:v]", "[0:v]"], chainOf, "", {
      rate: 44100,
      channels: 1,
    });
    // the held frame: one frame trimmed, cloned for the rest of the hold, clamped to the hold's length
    assert.match(graph, /trim=start=4\.000:end=4\.033,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=1\.967,trim=duration=2\.000/);
    // the hold's audio is silence shaped like the source's, XF longer for the crossfade (not the last piece)
    assert.match(graph, /anullsrc=r=44100:cl=mono,atrim=end=2\.020/);
    // the window's own content still plays, after the hold
    assert.match(graph, /trim=start=4\.000:end=10\.000/);
    // three video pieces still concat
    assert.match(graph, /concat=n=3:v=1:a=0/);
  });

  it("keeps the sound as long as the picture across holds (crossfades consume the overlaps)", () => {
    const XF = 0.02;
    for (const plan of [
      [piece(0, 4), piece(4, 4 + HOLD_SRC_SEC, 2), piece(4, 10)],
      [piece(0, 3), piece(3, 3 + HOLD_SRC_SEC, 1.5), piece(3, 6), piece(6, 6 + HOLD_SRC_SEC, 2.5)],
    ]) {
      const graph = jumpCutGraph(
        plan,
        10,
        plan.map(() => "[0:v]"),
        chainOf,
      );
      const audio = graph
        .split(";")
        .map((p) => /atrim=(?:start=([\d.]+):)?end=([\d.]+),asetpts=PTS-STARTPTS\[a\d+\]$/.exec(p))
        .filter((m): m is RegExpExecArray => !!m)
        .reduce((n, m) => n + Number(m[2]) - Number(m[1] ?? 0), 0);
      const video = plan.reduce((n, pc) => n + (pc.holdSec ?? pc.end - pc.start), 0);
      assert.ok(Math.abs(audio - XF * (plan.length - 1) - video) < 0.002, `audio ${audio} vs video ${video}`);
    }
  });

  it("a normal piece is unchanged when no hold is present", () => {
    const graph = jumpCutGraph([piece(0, 10)], 10, ["[0:v]"], chainOf);
    assert.doesNotMatch(graph, /tpad/);
    assert.match(graph, /\[0:a\]atrim=start=0\.000:end=10\.000/);
  });
});
