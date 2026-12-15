# <Feature>: <one line on what the user gets>

<!-- Copy to docs/specs/<feature>.md. Keep what applies; for a section that does not, write one line saying why.
     The pass behind these sections is docs/FEATURES.md. -->

## Job
When I <situation>, I want <outcome>, so that <why it matters>. What people do today instead.

## Prior art
How other tools do it (or that none does, and what is closest), with links. What to copy, what to avoid,
and where the pattern is known to backfire.

## Decisions
1. **<Shape>.** A field on an existing object, a setting, a stage? Why that and not a new kind or tool.
2. **<Default>.** The default and why; whether existing clips change on their next render (they should not).
   Where a setting sits in the precedence chain (PRINCIPLES.md, Product).
3. **<One plan>.** The shared function in `packages/shared` that decides what happens, and every caller:
   render, editor preview, services, MCP.

## What the user sees
- **Editor**: where the control is, its words, at desktop and phone width.
- **Preview**: what the editor preview shows and plays, and anything it cannot match the render on.
- **Rendered video**: what changes in the file (picture, sound, captions, length).

## Surfaces
| what | web | tRPC | MCP | CLI |
|---|---|---|---|---|
| <action> | <control> | `<procedure>` | `<tool { field }>` | `reelsaw <command> --<flag>` |

## Who else reads it
The code that reads the shape you changed without knowing your feature: templates, copy/paste, undo, range
clamping, the cold open, exports, posting limits, durations, webhooks, the decision log. Each: affected or
not, and what it does now. (Touchpoints in docs/FEATURES.md.)

## Must-be
- **Degrades, never fails.** What happens when an input is missing, too short or refused, and the event
  (`clip.*_skipped`) that says so.
- Invariants a test holds (sync, length, idempotence).

## Checks
- Tests: the shared plan, the graph or service shape.
- Evals: the suite and fixture, when pipeline behaviour changes.
- Local stack: the editor and the rendered file, with screenshots in the PR.

## Public copy
README, `website/`, the matching `docs/` page, the changeset, en / ru catalogues.

## Open
What is deferred and why.
