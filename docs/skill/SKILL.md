---
name: moeinmnia-ui
description: Use when adding or customizing UI components from @moeinmnia/ui (zero-dependency copy-in React components). Covers install, skins, RTL, and the rules the code follows.
---

# @moeinmnia/ui

Components are copied into the project (like shadcn/ui). There are 59 registry items; 10 have a documented Quickstart.

## Do
- Install with `npx @moeinmnia/ui add <name>`; dependencies are resolved for you. Run `npx @moeinmnia/ui list` to see everything.
- Import the one CSS file once, then import components from the copied folder (relative imports).
- Switch look with attributes on `<html>` or any subtree: `data-ui-skin`, `data-ui-theme`, `data-ui-shape="sharp"`, `data-ui-contrast="more"`, `dir="rtl"`.
- Override styles with your own unlayered CSS; library CSS lives in `@layer ui.*`, so yours wins without `!important`.
- Pass every visible label as a prop (no hard-coded strings); use logical CSS properties only.
- Run `npx @moeinmnia/ui diff` before upgrading; `add` does not overwrite local edits.

## Do not
- Do not add runtime dependencies for things the library already has.
- Do not use innerHTML, dangerouslySetInnerHTML, eval, new Function or inline style strings; set CSS variables via style.setProperty.
- Do not branch on the skin inside TSX; skins are token files.

## Items
- accordion: Single or multiple expandable sections (WAI-ARIA accordion): headings, aria-expanded, arrow/Home/End between headers.
- alert: Inline message with variants and icons. Announces only when asked (live), optional dismiss.
- aspect-ratio: Keeps media or any content at a fixed proportion with the native aspect-ratio property.
- avatar: Avatar with preloaded image, delayed fallback and an overlapping group.
- badge: Small status label with variants and asChild.
- base: Layer order + design tokens (light/dark; neutral zinc look by default).
- breadcrumb: Breadcrumb trail: nav landmark + ordered list, aria-current page, decorative separators, router links via asChild.
- button: Button with variants, sizes, asChild and a CSS-only loading state.
- button-group: Joins buttons into a single segmented control (RTL-safe logical radii).
- card: Surface with header (title, description, action), content and footer.
- checkbox: Native checkbox drawn with CSS: indeterminate, controlled or native-uncontrolled (react-hook-form friendly).
- collapsible: Show/hide a region: trigger and content are separate parts; CSS-only height animation.
- compose-refs: Merge multiple refs into one stable callback ref.
- create-context: Typed context factory with a helpful error outside the root.
- dialog: Modal dialog on native <dialog>: focus trap, inert background, Escape, top layer and focus restore come from the browser.
- dropdown-menu: WAI-ARIA menu button + menu: items, checkbox / radio items, labels, separators, type-to-find. Top layer, flip/shift positioning.
- empty-state: Placeholder for empty lists/results: icon, title (choose heading level), description, actions.
- field: Label + control + description + error wiring (ids, aria-describedby, aria-invalid, disabled, required).
- field-context: Optional context that wires controls to a Field (id, aria-describedby, invalid, disabled, required).
- icon-button: Icon-only Button with a REQUIRED label (aria-label + title).
- input: Text input. Works alone, with react-hook-form register, or inside Field.
- input-group: Input with icon/text/button addons under one border and focus ring.
- kbd: Keyboard key hint (semantic <kbd>).
- label: Styled <label>.
- link: Styled anchor; asChild for router links; safe external links.
- number-input: Spinbutton with steppers; parses Persian/Arabic digits; arrows, PageUp/Down, Home/End; clamps and rounds on commit.
- pagination: Pagination: pure getPaginationRange, composable parts, and a ready PaginationNav (buttons, or real links with renderHref).
- password-input: Password field with a reveal toggle (aria-pressed, translatable label).
- popover: Non-modal popup dialog anchored to a trigger: top layer (native popover), flip/shift positioning, focus in and back, Escape + outside press.
- progress: Determinate / indeterminate progress bar (role=progressbar), RTL-correct fill.
- radio-group: Radio group on native radios: native arrow keys, roving tab stop, RTL and form posting.
- scroll-area: Scroll container: native scrolling, thin themed scrollbar, optional scroll-driven edge fades. Zero JavaScript.
- select: Custom select (WAI-ARIA select-only combobox): keyboard, type-to-find, groups, flip/shift positioning, native popover top layer.
- separator: Divider. Decorative by default (role=none); real separator role on request.
- skeleton: Loading placeholder with a pulse (off for reduced motion).
- skin-brutal: Hard borders, offset shadows, press-down buttons.
- skin-glass: Translucent surfaces with backdrop blur and a blue-violet accent.
- skin-paper: Editorial: warm paper, serif type, hairlines, terracotta ink.
- skin-soft: Rounded, gentle shadows.
- skin-violet: Colourful and tactile: violet gradient fills, sheen, springy presses.
- slider: Single-thumb slider on native <input type=range> with a themed filled track; RTL aware.
- slot: asChild support: merge props, handlers, className, style and refs into the child.
- spinner: Loading indicator with a translatable screen-reader label (or decorative).
- stepper: Step indicator: ordered list, aria-current=step, complete/current/upcoming, optional click-back on completed steps; horizontal or vertical, RTL-correct.
- switch: Native checkbox with role=switch, RTL-correct thumb travel, uncontrolled or controlled.
- tabs: WAI-ARIA tabs: automatic or manual activation, RTL-aware arrow keys, pill or line variant, vertical orientation.
- textarea: Multiline input; optional CSS-only auto-resize.
- toast: Imperative toasts (toast(), toast.promise) with a persistent live region, pause on hover/focus/hidden tab, Escape and hotkey, top-layer rendering. No provider.
- toggle: Two-state toggle button (aria-pressed), controlled or uncontrolled.
- toggle-group: Single or multiple selection of toggles with roving focus (arrows, Home/End, RTL-aware).
- tooltip: Tooltip meeting WCAG 1.4.13: dismissible (Escape), hoverable, persistent. Hover delay + warm-up, keyboard focus, no touch. Top layer via native popover.
- use-controllable-state: Controlled/uncontrolled state with a stable setter.
- use-floating-layer: Top-layer floating surface (native popover=manual) anchored with usePosition. Shared by popover, tooltip and menus.
- use-outside-press: Detect pointer presses outside a set of elements (light dismiss).
- use-position: Anchored positioning: flip, shift, match-width, RTL-aware. Pure computePosition + a hook that writes CSS variables (no re-renders on scroll).
- use-presence: Keep content mounted while a CSS exit animation plays.
- use-roving-focus: Roving tabindex + arrow/Home/End navigation, RTL-aware, DOM-order based.
- use-typeahead: Type-to-find for listboxes and menus (prefix search, repeated-key cycling).
- visually-hidden: Screen-reader-only text with inline styles (no CSS needed).

Full details per item (accessibility, budgets, usage): see llms-full.txt.
