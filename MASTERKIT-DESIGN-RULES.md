# MasterKit design rules

These rules apply to every page in the project.

## Tokens first

- Use `masterkit-tokens.css` for colors, typography, spacing, grid, radii, borders and component sizes.
- Add a new semantic token when a value is reused or represents a design decision.
- Do not create a second page-level version of an existing token.
- Keep one authoritative rule per component/state. Later overrides are allowed only for responsive changes or a documented page variant.
- Do not use `!important`; fix cascade order, selector scope or component structure instead.

## Layout

- Desktop uses a six-column grid with 4px gutters and 24px page rails.
- Mobile uses 16px page rails and a two-column or one-column reflow, never squeezed desktop columns.
- Keep section spacing on the spacing scale. Avoid arbitrary offsets that are not tokens.
- Images keep their aspect ratio and use `object-fit: contain` for product cutouts and `cover` for editorial photography.
- No horizontal overflow at 320px and above.

## Typography

- Body text uses `var(--mk-font-body)`; display text uses `var(--mk-font-display)`.
- Use the defined type roles for body, label, heading, display, input and meta text.
- Headings use compact line-height; body copy uses 18px line-height.
- Do not synthesize extra font weights. The local font library provides Regular, Medium and Semi Expanded Medium.
- Equivalent components use the same type role and alignment.

## Color and controls

- Use color-role tokens, never page-specific hex values for shared UI.
- Red is reserved for primary actions, active states, alerts and club indicators.
- Interactive targets are at least 44px high where practical.
- Accordions use real buttons/details, correct `aria-expanded` state and one disclosure icon only.
- Focus styles remain visible and use the red focus token.

## QA before handoff

- Check desktop, tablet and 320px mobile widths.
- Check default, open, hover, focus and reduced-motion states.
- Check real Russian copy for wrapping, clipping and orphaned lines.
- Check every local `href`/`src` target exists.
- Run syntax and brace checks after CSS/JS edits.

### Strict design-system gate

Run `npm run consistency` before handoff. The gate fails when any of these are
true:

- a local page reference is broken;
- a search input does not use the canonical `.search-line` / `.search-input`
  contract;
- an interactive CTA is missing the shared `.mk-button` component;
- a legacy `.tag` is used instead of `.mk-tag` or `.search-mode-tag`;
- a component class has no CSS binding, an inline style is introduced, or
  `!important` is used;
- a referenced `--mk-*` token is undeclared;
- the strict CSS set has less than 90% token coverage or contains hardcoded
  visual values;
- required component typography contracts are incomplete.

Use `npm run consistency:report` while migrating existing pages. It prints all
violations without hiding them, but the normal `consistency` command remains a
blocking check and must pass for handoff.

## Consistency gate for UI changes

Before adding or changing an interface element:

- Find the existing component that has the same role and reuse its markup, class, typography, spacing and states.
- Bind new elements to an existing semantic style first. Add a new class only when the existing component cannot express the required variant.
- Keep shared search L/M markup and behavior synchronized; size differences belong only to documented variant tokens.
- Check that labels, headings, empty states, tables and controls use the same left guide, type role, color role and responsive rules as their neighboring components.
- Check default, hover, focus, active, loading, empty and reduced-motion states with real Russian content.
- Run `node masterkit-consistency-check.mjs` before handoff. The check validates local references, shared L/M search bindings, component CSS bindings and reuse of the common suggestion style.
