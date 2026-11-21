## Imported Claude Cowork project instructions

## Project workflow

- Reuse existing project elements and blocks instead of recreating them approximately.
- Scope rule: do not modify, refactor, roll back, or cache-bust the homepage (`masterkit-home.html` and its homepage styles/scripts) unless the user explicitly asks for a homepage change. When working on another page, keep homepage files out of the change set and verify the diff before handoff.
- Before implementing a UI change, locate the existing source component/page and copy its markup, styles, interaction logic, and responsive behavior.
- When moving a component to another page, keep the implementation identical wherever possible; change only the data source and the smallest required integration points.
- Do not replace an existing component with a visually similar custom version unless the user explicitly asks for a redesign.
- For popups, tables, headers, cards, and other repeated UI, treat the already implemented catalog version as the source of truth.

## Layout and component invariants

- Treat shared layout guides as fixed constraints: image, title, search field, summary, and table columns must align to the same grid. When changing spacing, adjust the element's width or internal spacing instead of shifting text or moving the established guides.
- Treat typography as part of the component contract: preserve the source font family, font file, weight, size, line-height, letter-spacing, color, and text-transform. Do not approximate typography by eye or introduce a substitute style.
- Strict text and color rule: every new text element MUST reuse an existing text style or documented component variant. Before adding markup or CSS, locate the canonical element with the same role and copy its complete typography contract: `font-family`, font file, `font-weight`, `font-size`, `line-height`, `letter-spacing`, `text-transform`, and color. Do not invent a one-off text style, fallback color, opacity, or responsive override.
- Strict token rule: every new color, typography value, spacing value, border, radius, and state color MUST come from an existing `--mk-*` design token or an existing component class. Do not use new hex, `rgb()`, `rgba()`, arbitrary `clamp()` values, raw font declarations, or magic numbers for a new role. If the required value does not exist, add the semantic token to `masterkit-tokens.css` first, then consume that token from the component; never hide the value as a local page-specific constant.
- Before handoff, verify each new or changed text node against its source component and each color declaration against `masterkit-tokens.css`. A visual approximation is not an acceptable reason to bypass an existing style or token.
- Treat screenshots and visual comments as evidence of the target state, not as permission to invent a component, typography role, weight, size, or interaction. Before changing markup or CSS, identify the canonical source component and copy its complete contract; if no matching style exists in the design system, do not create one by inference.
- Never add a local typography variant to make a preview resemble a screenshot. Do not introduce `Body large`, `Regular`, ad-hoc weights, or any other new role unless that exact role already exists as a documented `--mk-*` token and is used by the canonical source component.
- Do not create a parallel preview, disclosure, table, or result state when the requested pattern already exists elsewhere in the project. Reuse the existing markup, state model, data shape, and interaction; if the source cannot be located, stop and report the gap instead of fabricating an example.
- Before handoff, perform a source-contract check: every changed selector must point to an existing component or documented variant, every changed typography declaration must match the canonical source, and every screenshot-only style must be removed rather than preserved as a local exception.
- The catalog has one shared search component with two size variants: L for the main catalog search and M for the vehicle search inside the popup. Reuse the same markup, states, focus/line behavior, suggestions, keyboard logic, and interactions; only the documented size tokens may differ.
- Before editing either search, compare both L and M variants with the canonical implementation and keep their shared behavior synchronized. Do not create a separate approximate search implementation for the popup or another page.
- Component identity is strict: two elements may share one component name only when their markup structure, visual contract (typography, spacing, color, border/radius), states, motion, interaction, responsive behavior, and semantics are the same. A shared base class or similar appearance is not enough. If any of these differ materially, register separate components; use a variant only when that modifier is explicitly part of the canonical component contract and audit it as `Component + Variant`.

## Consistency check

- Every new UI element must be attached to an existing component class or a documented variant; do not introduce parallel typography, spacing or state rules for the same role.
- During audits, identify the canonical source component first and compare the complete contract, not just the class name. Report the exact component/variant and mark mismatches as unbound or variant-mismatch instead of silently attaching them to the nearest-looking component.
- Before handoff, run `node masterkit-consistency-check.mjs` and resolve any missing local references, unbound component classes or broken shared-search bindings.

## UI change execution gate

- For every UI change, identify the canonical source page/component before editing the target page. Make a short source map of its markup, CSS, JavaScript state logic, responsive rules, and tokens.
- Port the canonical implementation first. Do not recreate it with page-specific overrides, duplicate markup, or a second state model. Change only the data and the smallest integration points.
- Before adding a rule, search for all existing rules for the same component and state, including inline styles, media queries, `:has()` selectors, `position`, `display`, `z-index`, `sticky`, and `fixed`. Remove or consolidate conflicting legacy rules before adding the canonical rule.
- For scroll behavior, verify the complete state transition: initial state, threshold crossing, sticky state, tab offset, anchor scrolling, reverse scrolling, and mobile behavior. Check both CSS and the JavaScript class toggles together.
- After each meaningful UI change, visually inspect the actual target page in the browser at desktop and mobile widths and test the interaction states. Do not report the change as ready without visual confirmation; if browser inspection is unavailable, explicitly report that limitation.
- Treat a screenshot or comment as a target-state reference only. It never justifies an approximate local style when a canonical component already exists.

## Collaborative request protocol

- Before a chain of related UI edits, summarize the intended behavior and write down the non-negotiable invariants: what must change, what must remain unchanged, and which states/responsive breakpoints are in scope.
- When a new request conflicts with an earlier accepted rule, changes the direction of an interaction, or leaves an important behavior undefined, pause briefly and call out the conflict in plain language. Ask for confirmation when the choice materially affects the component; otherwise make the smallest safe assumption and state it.
- Gently interrupt a sequence of micro-adjustments when it is likely to create contradictory CSS or state logic. Suggest grouping the remaining decisions into one pass and offer a short set of concrete options rather than silently layering another override.
- After each meaningful checkpoint, restate the currently accepted rules so future edits do not accidentally reopen settled decisions or alter neighboring components.
- Use a state checklist for interactive UI: initial, loading, populated, empty/error, focused, selected, scrolled, reverse-scrolled, and responsive states. Verify transitions between states, not only their static screenshots.
- Treat the user's screenshots and visual observations as valuable evidence, while distinguishing symptoms from the underlying behavior that should be fixed. Prefer explaining the tradeoff and proposing a structural fix when a local tweak would create more complexity.
- Before handoff, report both what was changed and any baseline limitations or unresolved contradictions that could affect future iterations.

## Implementation self-check

### Repeated table blocks: spacing and divider rules

- Treat each repeated table block as one layout unit. Define its top/bottom padding, inter-block gap, and divider ownership at the block level before tuning individual rows.
- Use exactly one divider source at every boundary: either the previous block's bottom edge or the next block's top edge. Never combine cell borders, row pseudo-elements, tbody shadows, and block pseudo-elements for the same visual line.
- Keep the closed-state and expanded-state spacing contracts separate. A 4px closed-row inset must not override the canonical top alignment of the first expanded row; expanded rows must retain their established vertical rhythm.
- When a block contains a rowspan brand/model cell, do not add a border to that cell as a workaround for a missing row divider. Use one full-width block divider so the rowspan cannot create a partial duplicate line.
- For transitions between blocks, verify the complete sequence `expanded group → collapsed following model → next brand`. Check both the static result and the intermediate motion frames for duplicate, missing, or shifted lines.
- Before handoff, inspect computed `border-top`, `border-bottom`, pseudo-element, shadow, and padding values for the first and last rows of every block at both closed and expanded states. Capture a screenshot of the exact boundary under review.

- Do not change the typography, spacing, color, or interaction style of a neighboring element when the request targets one element. If a shared rule must change, identify every affected consumer before editing and report the scope.
- Do not stack local CSS overrides to compensate for a weak layout model. When an element jumps, flashes, changes columns, or loses its scroll position, inspect the DOM hierarchy, containing block, state transition, and existing media rules before adjusting timing or offsets.
- For interactive components, define the state model before tuning animation values. Keep loading, empty, populated, focused, selected, scrolled, and reverse-scrolled states explicit and make transitions deterministic.
- Do not silently reinterpret a visual symptom as a new design decision. Separate the observed problem from the proposed structural fix and confirm the fix preserves previously accepted behavior.
- Batch related motion and layout changes into one coherent implementation when possible. Avoid repeatedly changing one delay, gap, or label in isolation when the surrounding interaction is still unsettled.
- Preserve accepted decisions across rerenders, mode switches, responsive changes, and cache reloads. Pay special attention to one-time state such as “once moved down, do not move back up” and scroll positions that must survive content replacement.
- Use the canonical component contract and tokens before introducing any new rule. If the source contract is missing or contradictory, stop and surface the gap instead of approximating from a screenshot.
- Verify the actual target page after every meaningful UI change, including at least one desktop and one narrow viewport plus the relevant interaction path. Do not claim completion based only on source inspection or a static screenshot.
- Run syntax and project consistency checks before handoff, distinguish pre-existing failures from regressions, and never hide a known limitation in the completion report.
- When the implementation becomes more complex than the requested behavior, step back and propose simplifying the state model rather than continuing to add exceptions.

## Shared art-direction audit rules

- For any visual or art-direction audit, read [`.design/masterkit/ART-DIRECTION-RULES.md`](.design/masterkit/ART-DIRECTION-RULES.md) before starting. This file is the project-wide source of truth for the audit scope, screenshot annotations, six-column grid, consistency checks, spacing, icons, alignment, clipping, responsive behavior, severity levels, and report format.
- Treat the annotated screenshots as primary evidence. Keep the audit focused on frontend/layout and distinguish confirmed problems (red), confirmed good solutions (green), and open design questions (yellow).
