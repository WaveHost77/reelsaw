# Adding a feature

How a new capability lands in Reelsaw so it feels like part of the product, not a bolt-on. It
gathers the rules from [PRINCIPLES.md](PRINCIPLES.md) that a feature touches into one pass, in the
order you meet them. Contributions of every size are welcome: a small fix needs none of this beyond
the PR checklist, and a reviewer will help you through the rest. Agents (and people who like a
checklist) can run the `feature-cohesion` skill in `.agents/skills/`, which walks this page against
your branch.

## When to write a spec first

Write `docs/specs/<feature>.md` from [the template](specs/TEMPLATE.md) before most of the code when
the feature adds a field, a setting or a stage, changes what a rendered video looks or sounds like, or
touches more than one surface. Open it as a draft PR (or a [feature issue](../.github/ISSUE_TEMPLATE/feature.yml)
linking it) so the shape is agreed before the work is done twice. A spec is a page, not a ceremony:
[cold-open.md](specs/cold-open.md) is the long example; the freeze spec in
[#474](https://github.com/osbytes/reelsaw/pull/474) a short one.

## The pass

Each item is a question to answer in the spec or the PR description. "Not applicable" is a fine
answer when it says why.

1. **Job and prior art.** What is the user trying to get done, and how do other tools do it (or why
   none does)? A feature that copies a known pattern says which one; one that has none says so.
2. **Decide automatically; the setting is an override.** Does it need a setting at all? If so, where
   it sits in the precedence chain (PRINCIPLES, Product), its default, and why that default does not
   change existing clips on their next render.
3. **One plan, shared.** The logic that decides *what happens* (a span, a window, a curve) lives once
   in `packages/shared`, and the renderer, the editor preview, the services and the MCP tools all call
   it: `planTeaser` (cold open), `planPunchIns` (zooms), `freezeWindows` (freeze, #474). Two copies drift,
   and the drift is a bug a user sees as "the preview lied".
4. **The preview is a surface.** What the editor shows is what renders: timing, sound, layers,
   captions. When it cannot be (the preview plays the source, so jump cuts are not applied), say so in
   the spec and, where a user would be surprised, in the UI.
5. **Every surface, same service.** Web, tRPC, MCP and CLI reach it through the same service code
   (PRINCIPLES, Surfaces). MCP: a field on an existing tool before a new tool; describe it in the tool
   text the agent reads; `mcp-definitions.test.ts` holds the budget. CLI: a flag, or say it is set
   through JSON. Fill the surfaces table in the spec.
6. **Who else reads what you changed.** A new field or a longer video reaches code that never
   mentions your feature: templates, copy and paste, undo, range clamping, the cold open, exports,
   posting limits, durations shown in lists, webhooks, the decision log. Search for the readers of the
   shape you changed, not for your feature's name. [Touchpoints](#touchpoints) lists the usual ones.
7. **Failure degrades, it does not fail.** What happens when an asset is missing, a window is too
   short, a model says no? Name the fallback and the event that tells the user (`clip.*_skipped`).
   Never fail a render for an optional part of it.
8. **Proof.** Unit tests for the shared plan; an eval fixture when pipeline behaviour changes
   ([EVALS.md](EVALS.md)); and, for anything visible, the feature run on a local stack: the editor at
   desktop and phone width, the rendered file checked (frames, length, loudness), with screenshots in
   the PR.
9. **Words.** Every string through the catalogue (en, ru, pseudo-locale). Public copy in the same
   change: README, `website/`, the matching `docs/` page, a changeset (PRINCIPLES, Process).

## Field ledgers

Where a shape is read by several surfaces, a ledger in `packages/shared` makes a new field impossible
to forget: a `Record<keyof Shape, …>` that must name every field and say what each surface does with
it, so the build fails until it does. `layer-surfaces.ts` covers clip layers (the editor preview and
the CLI); `test/layer-surfaces.test.ts` checks the CLI flags it names exist. When a review finds a
field that one surface ignored, extend the ledger pattern to that shape rather than adding a sentence
here.

## Touchpoints

Where the usual feature shapes are read. Use it as a starting point for `rg`, not as the full list.

| You add or change | Also check |
| --- | --- |
| A clip-layer field | `library/layers.ts` (`cleanLayers` keeps it), `layer-surfaces.ts`, the template schema and apply, the editor preview (`ClipEditor` `previewOverlaysAt`, `VerticalPreview`), copy/paste, `cli.ts` `clip-layers`, the `update_clip` description, `docs/specs/library.md` |
| A style field | `resolveStyle` precedence, the style panel and "Apply to all clips", project defaults, `update_project_style` / `update_clip`, the preview's rendering of it, layer templates that carry style |
| A project setting | shared defaults, user defaults, the create form, `projects.settings`, `update_project`, the README precedence table |
| Anything that changes the rendered length | `outDurationSec` in diagnostics, the rendered length (`renderedSec` from #474: posting limits, publish, export manifest), the cold open and bumpers joined around it, the editor's time display |
| A pipeline stage or model call | a versioned `ctx.step`, an eval suite and fixture, the operator CLI (`status`, `events`), `TROUBLESHOOTING.md` |
| A new event | the event catalogue and its plain-language message, webhooks, `get_project_events` |

## The PR

Describe it in the shape [#343](https://github.com/osbytes/reelsaw/pull/343) and
[#452](https://github.com/osbytes/reelsaw/pull/452) use: **What** it does, the **Default** and why,
**How** (the shared plan, the render, the preview), **Surfaces** (web, MCP, CLI, docs), **Checked**
(tests, evals, the local-stack run with screenshots) and what was **not checked**. The
[PR template](../.github/pull_request_template.md) carries the checklist.

## Worked example: freeze layers

[#474](https://github.com/osbytes/reelsaw/pull/474) added a layer that pauses the clip while it plays.
The renderer was right on the first pass; review found what the pass above would have caught:

| Missed | Pass item | Fixed by |
| --- | --- | --- |
| The editor preview never froze and kept banner sound muted | 3, 4 | `freezeWindows` shared by render and preview; the preview holds the frame |
| Posting checked platform limits against the source span, not the longer file | 6 | `renderedSec`, used by posting, publishing and the export manifest |
| A freeze on a missing asset still held a silent frame | 7 | freezes load their assets first and skip unusable ones |
| Audio drifted 20 ms per hold; music ducked under the banner | 8 | a graph test summing audio and video lengths; banner sound mixed after the music |
| `freeze` / `sound` had no CLI flag and no public copy | 5, 9 | the field ledger now fails the build until each field names its CLI flag and preview behaviour |
