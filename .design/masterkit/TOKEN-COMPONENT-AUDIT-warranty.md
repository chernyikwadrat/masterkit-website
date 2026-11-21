# Tokenization и component coverage — «Гарантия»

Дата аудита: 12.11.2026  
Scope: `masterkit-warranty.html`, `masterkit-warranty.css`, `masterkit-warranty.js` и потребляемые ими shared CSS/JS.

## Короткий вывод

| Ось | Оценка | Статус |
|---|---:|---|
| Tokenization coverage страницы | 98% per-file coverage checker-а (186/190); 100% разрешение `--mk-*` refs | Хорошо, но есть локальные geometry/utility значения |
| Component coverage страницы | 8 canonical/shared patterns + 4 shared header atoms | Основные повторяемые блоки привязаны |
| Consistency checker | 2 project-level warnings | Не warranty-specific: общий visual coverage 69% и baseline hardcoded values |

## Source map

| Зона | Канонический источник | Реализация на Warranty | Статус |
|---|---|---|---|
| Hero/header | `masterkit-header.css/js`, `.hero-image` page pattern | `.mk-topbar`, `.mk-brand`, `.mk-logo`, `.mk-nav`, `.mk-search`, `.page-title` | canonical header + page composition |
| Section navigation | `mk-tag` в `masterkit-components.css` | `.warranty-tags` + `mk-tag`, `mk-tag--active` | canonical component |
| Warranty terms | page-specific editorial/table composition | `.warranty-terms`, `.warranty-table`, `.warranty-row` | page-specific composition; no missing shared table component |
| Warranty case | `mk-card` + disclosure contract | `.mk-card.warranty-card`, `.mk-disclosure-trigger`, `.mk-disclosure-icon`, `.mk-disclosure-panel` | canonical component + documented variant |
| Disclosure state | `MasterKitComponents.bindDisclosureGroup` | `masterkit-warranty.js`, `data-warranty-benefits` | canonical state model |
| Appeal steps | `mk-step` | `.mk-step` with required `__number`, `__title`, `__copy` | canonical component + layout variant |
| Documents | `mk-document-group/list/note` | two `.mk-document-group` columns | canonical component + layout variant |
| Question banner | `mk-banner` | `.mk-banner.warranty-banner` | canonical component + placement variant |
| FAQ | native `mk-details` accordion | `<details class="mk-details">` + `mk-disclosure-icon` | canonical component + page layout variant |

## 1. Tokenization audit

### Coverage evidence

- `masterkit-warranty.css`: 263 `var(--mk-*)` references, 63 unique tokens.
- Undefined token references: **0**.
- CSS checker: per-file coverage for `masterkit-warranty.css` — **98% (186/190)**; global typography coverage in the current report — **100% (380/380)**.
- Shared tokens consumed by Warranty include page geometry, grid, spacing, type, colors, borders, radii, control heights, icon sizes and warranty-specific semantic measures.

### Token families actually consumed

| Семантика | Примеры | Оценка |
|---|---|---|
| Цвета | `--mk-red`, `--mk-ink`, `--mk-white`, `--mk-color-muted-soft`, `--mk-color-muted-60`, hero overlay | canonical |
| Typography | `--mk-font-body`, `--mk-font-display`, `--mk-type-*`, `--mk-warranty-*` | canonical; no raw font declarations |
| Spacing | `--mk-space-*`, `--mk-page-gutter`, `--mk-grid-gap` | canonical |
| Grid/layout | `--mk-grid-columns`, `--mk-grid-columns-tablet`, `--mk-warranty-benefit-columns` | canonical/page semantic |
| Borders/radii | `--mk-border-light`, `--mk-border-none`, `--mk-radius-pill` | canonical |
| Asset/state | `--mk-warranty-open-icon`, `--mk-warranty-note-icon` | semantic asset tokens |
| Component geometry | `--mk-control-height-mobile`, `--mk-icon-small`, `--mk-search-min-block-size` | canonical |

### Findings

| ID | Evidence | Status | Severity | Recommendation |
|---|---|---|---|---|
| T-01 | All `var(--mk-*)` refs in `masterkit-warranty.css` resolve to declarations in `masterkit-tokens.css`. | pass | — | Preserve. |
| T-02 | `masterkit-warranty.css:23` uses `width: 50%`; `grid-template-columns` uses CSS layout keywords such as `minmax`, `repeat`, `max-content`, `1fr`. | utility/layout values | P2 | Do not tokenize utility keywords only for coverage. Keep unless a semantic page measure is required. |
| T-03 | `masterkit-warranty.css:153` uses `border-top: 0` while the equivalent border reset token `--mk-border-none` exists and is already used elsewhere in the file. | token mismatch | P2 | Replace with `border-top: var(--mk-border-none)` for contract consistency. |
| T-04 | Breakpoints `761px`, `1300px`, `1023px`, `760px`, `480px` are page-local media geometry. | page geometry | P2 | Leave as responsive thresholds unless the project defines breakpoint tokens; do not add tokens solely to inflate coverage. |
| T-05 | `.warranty-faq-icon` and `.warranty-benefit-icon` duplicate most of the icon contract instead of consuming a more complete shared disclosure-icon variant. | component/token duplication | P1 | Consider documenting a formal `mk-disclosure-icon--warranty` variant or moving the shared visual contract into the component layer. |
| T-06 | `--mk-warranty-heading-size`, `--mk-warranty-lead-size`, `--mk-warranty-table-line` and document measure tokens are semantically named and consumed only by Warranty. | page semantic tokens | pass | Keep; these are real Warranty roles, not arbitrary aliases. |
| T-07 | Project checker reports 69% visual token coverage and 231 hardcoded visual values. Examples point to `masterkit-responsive.css`, `catalog-search.css` and other files, not Warranty. | baseline | P1 project-level | Track separately; do not “fix” unrelated files in this page audit. |

### Token audit conclusion

The Warranty page is tokenized at the page layer with no missing references. The remaining issues are contract precision (`border-top: 0`), local responsive/layout utilities, and a duplicated disclosure-icon visual contract. No new color, typography role, raw font, shadow or local design token is required for the current page.

## 2. Component coverage audit

| Block | Markup evidence | Full contract | Status | Severity |
|---|---|---|---|---|
| Header | `.mk-topbar`, `.mk-brand`, `.mk-logo`, `.mk-nav`, `.mk-search` | Shared header markup and header JS are used | canonical component | — |
| Section tags | `a.mk-tag.mk-tag--active` and `a.mk-tag` | Shared tag typography, active state, radius, focus and responsive behavior | canonical component | — |
| Terms table | `.warranty-table` / `.warranty-row` | No existing shared table component is declared; page owns editorial grid | page-specific composition | — |
| Case card | `.mk-card.warranty-card` | Shared card surface plus Warranty placement/padding | component + documented variant | — |
| Benefit accordion | `.mk-disclosure-trigger` + `.mk-disclosure-panel` + `data-warranty-benefits` | Shared disclosure JS, `aria-expanded`, generated `aria-controls`, hidden panel state | canonical component + state variant | — |
| Benefit icon | `.mk-disclosure-icon.warranty-benefit-icon` | Shared icon class plus Warranty-specific geometry/background state | component + variant; visual rules partly duplicated | P1 |
| Steps | `.mk-step` + `mk-step__number/title/copy` | Required anatomy is present; parent owns four-column/two-column/one-column layout | canonical component + layout variant | — |
| Documents | `.mk-document-group`, `.mk-document-list`, `.mk-document-note` | Shared numbering, typography, note anatomy; page owns column measures | canonical component + layout variant | — |
| Banner | `.mk-banner.warranty-banner` | Shared red notice contract; page owns placement and overhang | canonical component + placement variant | — |
| FAQ | native `<details class="mk-details">` + shared panel | Shared details semantics and accordion JS; page owns icon and row layout | canonical component + layout variant | — |
| FAQ icon | `.mk-disclosure-icon.warranty-faq-icon` | Shared disclosure icon class plus Warranty-specific overrides | component + variant; visual rules partly duplicated | P1 |

### Component contract findings

| ID | Evidence | Status | Severity | Recommendation |
|---|---|---|---|---|
| C-01 | All repeated interactive case rows use the shared disclosure classes and `bindDisclosureGroup`; no parallel JS state model exists. | pass | — | Preserve. |
| C-02 | FAQ uses native `<details>` and the shared `mk-details` controller; it is not a second custom accordion implementation. | pass | — | Preserve. |
| C-03 | `mk-step` anatomy is complete on all four steps: `__number`, `__title`, `__copy`. | pass | — | Preserve. |
| C-04 | Both document columns use `mk-document-group` and `mk-document-list`; the note uses `mk-document-note`. | pass | — | Preserve. |
| C-05 | `warranty-benefit-trigger` and `warranty-faq-icon` add page-specific visual rules that partially restate shared disclosure styles. | variant mismatch risk | P1 | Register/document the Warranty disclosure-icon variant or consolidate the shared rules. |
| C-06 | Terms table has no matching canonical table component in the component registry. | open component gap | P2 | Keep page-specific composition; do not invent a generic table component without another consumer. |
| C-07 | The page uses generic `.body` and `.page-title` classes in addition to component classes. | legacy/shared typography dependency | P2 | Verify these classes against their canonical source; migrate only if a documented component contract exists. |
| C-08 | The last sidebar tag points to `#question`, while the banner precedes FAQ and is not a section heading. | information architecture question | P2 | Confirm whether the tag should target the banner or a dedicated question section. This is not a token issue. |

## 3. State and responsive coverage

| Area | Covered in source | Audit status |
|---|---|---|
| Benefit initial closed/open | `hidden`, `aria-expanded`, `.is-open` | source pass |
| Benefit toggle | shared `bindDisclosureGroup` | source pass |
| FAQ closed/open | native `details[open]`, shared controller | source pass |
| Focus-visible | inherited shared component rules | source pass; browser confirmation pending |
| Desktop grid | six-column grid and sticky sidebar | source pass |
| Tablet | 4-column grid at `761–1023px`, content stack | source pass |
| Mobile | block layout, horizontal tag rail, 2-column/1-column steps | source pass |
| Narrow 320px | no browser confirmation in this pass | open verification |
| Horizontal overflow | `overflow-x: clip` and horizontal tag rail | source evidence only; browser confirmation pending |

## 4. Checks

- `node masterkit-consistency-check.mjs --report-only` — completed; 2 project-level violations remain: overall visual token coverage 69% and baseline hardcoded visual values.
- `node --check masterkit-warranty.js` — passed.
- `git diff --check` for Warranty files — passed.
- Homepage was not part of this audit change set; the working tree already contains pre-existing homepage modifications, so untouched status cannot be inferred from the current global diff.
- Browser verification of the current local checkout is pending: the local HTTP server could not bind in the restricted environment (`Operation not permitted`). Existing Warranty desktop audit screenshots were treated as prior evidence, not as a new responsive verification.

## Recommended order

1. P1: consolidate/document the Warranty disclosure-icon variant.
2. P2: replace the single `border-top: 0` with `--mk-border-none`.
3. P2: confirm the `#question` navigation target and whether `.body`/`.page-title` are still canonical.
4. Separate follow-up: address project-wide token baseline outside the Warranty scope.

## 5. Desktop screenshot evidence

Only desktop evidence is included in this audit. All listed files were checked for valid image dimensions; the broken compositor-artifact full-page capture was excluded.

### Tokenization coverage evidence

Green marks a confirmed token consumer, red marks an actual token-contract issue, and yellow marks a CSS utility/layout value deliberately excluded from token coverage. These are fresh 1440×900 desktop captures from the current local checkout.

- [01 — Hero and terms](warranty-token-audit-screens/token-desktop-01.png)
- [02 — Terms and warranty case](warranty-token-audit-screens/token-desktop-02.png)
- [03 — Warranty case and appeal steps](warranty-token-audit-screens/token-desktop-03.png)
- [04 — Appeal steps and documents](warranty-token-audit-screens/token-desktop-04.png)
- [05 — Documents, banner and FAQ](warranty-token-audit-screens/token-desktop-05.png)

### Component coverage evidence

- [Header, tags and first content section bindings — 1440×900](warranty-audit-screens/warranty-component-bindings-desktop-1.png)
- [Card and disclosure bindings — 1440×900](warranty-audit-screens/warranty-component-bindings-desktop-2.png)
- [Steps and document component bindings — 1440×900](warranty-audit-screens/warranty-component-bindings-desktop-3.png)
