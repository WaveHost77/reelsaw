---
name: feature-cohesion
description: >-
  Walk a new or changed Reelsaw feature through the cohesion pass in docs/FEATURES.md: one shared
  plan for the render and the editor preview, every surface (web, MCP, CLI) on the same service,
  the code that reads the changed shape, graceful failure, proof on a local stack, and public copy.
  Use before opening or while reviewing a feature PR, when writing a spec, when a contributor asks
  what a feature needs to be "done", or when a review finds a surface that ignores a new field.
  Not for bug fixes alone (PRINCIPLES.md "Fix the class" covers those) or for whole-project audits
  (project-audit).
---

# Feature cohesion

A feature is cohesive when a user, an agent and an operator all meet the same behaviour, the editor
preview shows what renders, and nothing that reads the feature's data is surprised by it. This skill
checks a branch or PR against that, finds the gaps, and fixes or reports them. Read
[docs/FEATURES.md](../../../docs/FEATURES.md) first: it is the pass this skill runs, with the
touchpoint table and the worked example. The rules behind it are in `docs/PRINCIPLES.md`.

## Inputs

| Input | Default |
| --- | --- |
| Target | The current branch against `origin/main`; or a PR number (`gh pr diff <n>`; read files at the PR head, never check out over local work) |
| Mode | `review` (report the gaps); `build` when asked to finish the feature (fix them) |
| Spec | `docs/specs/<feature>.md` in the diff, if any |

## Steps

1. **Name the shape.** From the diff, list what the feature adds or changes: schema fields (zod in
   `packages/shared`), settings, style fields, stages, events, the rendered length or sound. That
   list, not the feature's name, drives the search.
2. **Find the readers.** For each shape, `rg` its type, field and helper names across `apps/` and
   `packages/`. Start from the touchpoint table in FEATURES.md, then follow the code: every reader
   that is not in the diff is a question (does it need to know?). Check the field ledgers
   (`packages/shared/src/layer-surfaces.ts`): a new layer field must have an entry.
3. **Walk the pass.** Answer the nine items in FEATURES.md for this diff. For each, cite the file and
   line that satisfies it, or record a gap with a concrete failure ("a 60 s clip with a 3 s freeze
   posts as 63 s; Instagram's 60 s limit is checked against 60").
4. **Check the preview against the render.** Find where the render decides the behaviour and where the
   editor preview does; they should call the same shared function. If you can run the stack
   (`AGENTS.md`, deploy under its own compose project), play the feature in the editor and inspect the
   rendered file (frames with ffmpeg, length with ffprobe, loudness with `volumedetect`). Say which of
   these you could not run.
5. **Report or fix.**
   - `review`: one table, most important first: gap, where, failure, fix, and which pass item. Gaps in
     the render or data come before preview gaps, which come before copy.
   - `build`: fix the gaps in the order of the table, one commit per concern, `git commit -s`. A gap
     that keeps recurring gets the strongest guard that fits (a ledger, a shared helper, a test), per
     PRINCIPLES "Fix the class".
6. **Fill the PR description** in the shape of the PR template: What, Default, How, Surfaces, Checked,
   not checked.

## Judgement

- A gap is only a gap if a user, agent or operator can hit it. "The CLI has no flag" is a gap only if
  the CLI cannot set it at all; `--set` JSON counts when the ledger says so.
- Do not ask for a spec on a small change. Ask for one when the pass finds more than two gaps or the
  feature changes what a rendered video looks or sounds like.
- Contributors outside the core team get the table and an offer to help, not a wall of requirements:
  the goal is to make the next feature easier to land, not to keep this one out.
- When the same gap shows up in a second feature, propose a guard (a ledger for that shape, a shared
  helper, a test) in a separate PR and add a row to FEATURES.md's touchpoints.
