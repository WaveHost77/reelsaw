# Adding a feature

How a new capability gets into Reelsaw: first whether it belongs here at all, then how it fits in so
it feels like part of the product, not a bolt-on. The rules come from [PRINCIPLES.md](PRINCIPLES.md);
this page puts the ones a feature touches in the order you meet them. Contributions of every size are
welcome: a small fix needs none of this beyond the PR checklist, and a reviewer will help with the
rest. Agents (and people who like a checklist) can run the `feature-cohesion` skill in
`.agents/skills/` on an idea, an issue, a spec or a branch.

## When to write a spec first

Write `docs/specs/<feature>.md` from [the template](specs/TEMPLATE.md) before most of the code when
the feature adds a field, a setting or a stage, changes what a rendered video looks or sounds like, or
touches more than one surface. Open it as a draft PR (or a [feature issue](../.github/ISSUE_TEMPLATE/feature.yml)
linking it) so the fit and the shape are agreed before the work is done twice. A spec is a page, not a
ceremony: [cold-open.md](specs/cold-open.md) is the long example; the freeze spec in
[#474](https://github.com/osbytes/reelsaw/pull/474) a short one.

## Part 1: Does it belong?

Answer these as a skeptic, not as the person who wants the feature. The point of this part is to find
the reasons not to build it and see what survives. "Not now", "a smaller thing" and "an integration,
not core" are good outcomes when they are reached early, before the code. Code that already exists is
not a reason: judge the feature as if it were an idea. Write the answers in the spec's Fit section or
the issue.

**What Reelsaw is**: long videos in, finished shorts out, with the decisions made for you, each one
explained and reversible; driven from the web, an agent or the CLI; self-hostable. **What it is not**:
a general video editor (Premiere and CapCut do that well), a social media suite, or a model
playground. A feature that pulls toward one of those needs a stronger case.

1. **Whose job, and how do we know?** Name the user (a creator clipping their own show, an agency, an
   agent pipeline) and the evidence: issues, repeated requests, issue reports, the step people do by
   hand or in another tool after Reelsaw. One person's wish, the maintainer's included, is a
   hypothesis, not evidence.
2. **Toward the promise, or away?** Making the automatic result better or the review faster moves
   toward it. Adding a manual step the user must learn and repeat on every clip moves toward a general
   editor.
3. **Can Reelsaw decide it?** If a person must place, time or tune it by hand, what is the automatic
   version (the picker suggests it, a template carries it), and is the manual one a step toward that
   or a substitute for it? A new setting needs a reason the app cannot decide (PRINCIPLES, Product).
4. **What does it cost forever?** Every field is handled by every surface, the preview, templates, the
   MCP tool text (a context budget paid on every agent conversation), docs and evals, and by every
   later feature that reads the same shape. Who maintains it, and what does it make harder?
5. **Is there a smaller or existing way?** Do existing features compose into it (a cut and an image
   layer, a template)? Could it live outside the core: an MCP-driven integration, a recipe in the docs,
   an [n8n flow](n8n/)?
6. **What do other products show?** Who has it and how it is used; who had it and removed it; if no
   clip tool has it, whether that is a gap or a sign the job belongs in an editor. Sources and dates
   ([RESEARCH.md](RESEARCH.md) holds the competitor audit).
7. **The case against.** Write the strongest argument not to build it, as its opponent would. What
   would make us remove it in a year? Whom does it confuse? What goes wrong when it is on every clip?

The verdict is one of: **build**; **build smaller** (say what is cut); **reshape** (the automatic
version, or a different home); **outside the core** (integration or recipe); **not now** (say what
evidence would change it). A "not now" for a contributor comes with the reasons, thanks, and what
would change it: their work often seeds the version that lands.

## Part 2: Does it fit in?

Each item is a question to answer in the spec or the PR description. "Not applicable" is a fine
answer when it says why.

1. **Settings and defaults.** If it needs a setting after Part 1, where it sits in the precedence chain
   (PRINCIPLES, Product), its default, and why that default does not change existing clips on their
   next render.
2. **One plan, shared.** The logic that decides *what happens* (a span, a window, a curve) lives once
   in `packages/shared`, and the renderer, the editor preview, the services and the MCP tools all call
   it: `planTeaser` (cold open), `planPunchIns` (zooms), `freezeWindows` (freeze, #474). Two copies drift,
   and the drift is a bug a user sees as "the preview lied".
3. **The preview is a surface.** What the editor shows is what renders: timing, sound, layers,
   captions. When it cannot be (the preview plays the source, so jump cuts are not applied), say so in
   the spec and, where a user would be surprised, in the UI.
4. **Every surface, same service.** Web, tRPC, MCP and CLI reach it through the same service code
   (PRINCIPLES, Surfaces). MCP: a field on an existing tool before a new tool; describe it in the tool
   text the agent reads; `mcp-definitions.test.ts` holds the budget. CLI: a flag, or say it is set
   through JSON. Fill the surfaces table in the spec.
5. **Who else reads what you changed.** A new field or a longer video reaches code that never
   mentions your feature: templates, copy and paste, undo, range clamping, the cold open, exports,
   posting limits, durations shown in lists, webhooks, the decision log. Search for the readers of the
   shape you changed, not for your feature's name. [Touchpoints](#touchpoints) lists the usual ones.
6. **Failure degrades, it does not fail.** What happens when an asset is missing, a window is too
   short, a model says no? Name the fallback and the event that tells the user (`clip.*_skipped`).
   Never fail a render for an optional part of it.
7. **Proof.** Unit tests for the shared plan; an eval fixture when pipeline behaviour changes
   ([EVALS.md](EVALS.md)); and, for anything visible, the feature run on a local stack: the editor at
   desktop and phone width, the rendered file checked (frames, length, loudness), with screenshots in
   the PR.
8. **Words.** Every string through the catalogue (en, ru, pseudo-locale). Public copy in the same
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
[#452](https://github.com/osbytes/reelsaw/pull/452) use: **What** it does, **Why it belongs** (the Part 1 verdict), the **Default** and why,
**How** (the shared plan, the render, the preview), **Surfaces** (web, MCP, CLI, docs), **Checked**
(tests, evals, the local-stack run with screenshots) and what was **not checked**. The
[PR template](../.github/pull_request_template.md) carries the checklist.

## Worked example: freeze layers

[#474](https://github.com/osbytes/reelsaw/pull/474) added a layer that pauses the clip while it plays.
The renderer was right on the first pass. The PR did not ask the Part 1 questions, and review found
what Part 2 would have caught:

| Missed | Item | Fixed by |
| --- | --- | --- |
| Fit was never argued. A hand-placed freeze is a manual editing step: Premiere's frame hold and CapCut's freeze do it, no clip tool we checked automates it | 1.2, 1.3, 1.6 | Verdict in review: build, as a layer option, because it is two fields and a template carries it to every clip. Open: whether the picker should suggest it, which would make it Reelsaw's rather than an editor's |
| The editor preview never froze and kept banner sound muted | 2.2, 2.3 | `freezeWindows` shared by render and preview; the preview holds the frame |
| Posting checked platform limits against the source span, not the longer file | 2.5 | `renderedSec`, used by posting, publishing and the export manifest |
| A freeze on a missing asset still held a silent frame | 2.6 | freezes load their assets first and skip unusable ones |
| Audio drifted 20 ms per hold; music ducked under the banner | 2.7 | a graph test summing audio and video lengths; banner sound mixed after the music |
| `freeze` / `sound` had no CLI flag and no public copy | 2.4, 2.8 | the field ledger now fails the build until each field names its CLI flag and preview behaviour |
