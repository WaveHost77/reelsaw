<!--
Thanks for contributing. A small fix can delete the sections that do not apply.
A feature follows docs/FEATURES.md; #343 and #452 are good examples of the description.
-->

## What and why

## Why it belongs
<!-- For a feature: whose job, the evidence, the case against, and the verdict (docs/FEATURES.md Part 1). Link the spec or issue if it is there. -->

## Default
<!-- For a feature: the default, and whether existing clips change on their next render. -->

## How

## Surfaces
<!-- Web, editor preview, MCP, CLI, docs. Say "n/a" with a reason where one does not apply. -->

## Checked
<!-- Tests, evals, and what you ran on a local stack (screenshots for anything visible). Also what you did not check. -->

## Checklist
- [ ] One concern, about 400 changed lines or fewer (generated files aside); commits signed off (`git commit -s`)
- [ ] Typecheck both apps, `pnpm format && pnpm lint && pnpm guards`, the tests that cover the change
- [ ] A fix names its class, fixes the siblings, and adds the strongest guard that fits (PRINCIPLES.md, Process)
- [ ] A feature: the fit questions were answered honestly, including the case against
- [ ] A feature: the logic both the render and the editor preview use lives once in `packages/shared`
- [ ] A feature: reachable over MCP and the CLI through the same service code as the screen
- [ ] A feature: the code that reads what you changed (templates, exports, lengths, limits…) was checked
- [ ] A feature: the preview matches the render, or the difference is written down
- [ ] Strings through the catalogue; README, `website/`, `docs/` and a changeset updated
