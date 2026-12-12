# @moeinmnia/ui

Zero-dependency, copy-in React components. **Native-first**, **CSS-skinnable**, accessible.

```bash
npx @moeinmnia/ui init --skin brutal
npx @moeinmnia/ui add button dialog     # only what you ask for (+ tiny primitives it needs)
```

```tsx
import "./components/ui/ui.css";                       // once
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogTitle } from "@/components/ui/dialog";
```

Pick a skin with an attribute — on `<html>` or any subtree: `<html data-ui-skin="brutal" data-ui-theme="dark">`.

## Look & feel
The default is a clean neutral (zinc) look in the spirit of shadcn/ui: flat filled buttons, 1px hairlines, tiny shadows, a soft 3px focus ring, 36px controls.
One attribute changes the personality: `data-ui-skin="violet | glass | soft | brutal | paper"` (+ `data-ui-theme="light|dark"`, `dir="rtl"`).
Skins are token files (colour, radius, depth, type, motion); components never branch on the skin.

**Shape is a separate axis:** `data-ui-shape="sharp"` squares every corner (buttons, inputs, cards, avatars, switches, progress...) on top of ANY skin,
so default + sharp, violet + sharp, glass + sharp... all work. Radios stay round on purpose (a square radio looks like a checkbox).

Accessibility note: the default hairline borders are intentionally light, like shadcn. For >= 3:1 control borders, set
`data-ui-contrast="more"` or rely on the OS setting (`prefers-contrast: more` is honoured automatically, in every skin).
`glass` depends on what is behind it, so verify contrast on your own backgrounds.

`npm run shots` renders every skin x light/dark (+ RTL) into `build/shots/`; `npm run check:css` runs the real React components in headless Chrome (focus trap, top layer, flip positioning, invoker commands, controlled refusal) and verifies in a real browser that the contrast mode works, that accordion/collapsible height really animates and closed content is unreachable, and that the sharp shape squares 18 components on every skin.

## Web platform features used (and what happens without them)
Researched in Dec 2026; every feature has a fallback, none needs a polyfill dependency.

| Feature | Support (as researched) | Used for | Without it |
|---|---|---|---|
| Popover API | Baseline | Select list, Popover, Tooltip, DropdownMenu, Toaster (top layer) | `position: fixed` + z-index |
| Invoker commands (`command`/`commandfor`) | Baseline since Dec 2025 | Dialog trigger/close work **before hydration** | click handlers do it |
| `<dialog closedby>` | Chrome/Firefox, newer Safari | native light dismiss | pointer logic |
| `contrast-color()` | Chrome 147, Firefox 146, Safari 26 | readable button text on any accent | explicit `--ui-accent-fg` per skin |
| Scroll-driven animations | Chrome, Safari 26; Firefox recent | ScrollArea edge fades | no fade, content still scrolls |
| `light-dark()`, `color-mix()`, `:has()`, `@starting-style`, `allow-discrete` | broadly available | themes, depth, enter/exit animation | — |
| CSS anchor positioning | **partial** in every engine (caniuse) | not used yet | we keep our JS `usePosition` (flip, shift, RTL) |
| `appearance: base-select` | Chrome 135+, Safari 27, **not Firefox** | not used | custom `Select` stays |
| `interestfor` / `popover=hint` | Chromium only | NOT used yet: Tooltip runs on own hover/focus logic everywhere (interestfor stays a planned enhancement) | own hover/focus logic |

## Why it's different
- **No runtime deps, no Tailwind, no provider.** Components are plain React + a small CSS file using variables.
- **Skins are CSS files**, not code. A skin overrides tokens (`--ui-radius-md`, `--ui-shadow-sm`, …). Adding one never touches a component.
- **You override with your own CSS** (or Tailwind utilities): everything ships in `@layer ui.*`, so unlayered CSS always wins. No `tailwind-merge`.
- **Native-first**: Dialog is a real `<dialog>` — browser-provided focus trap, inert background, Escape, top layer (no portal → scoped skins work on overlays), focus restore.
- **Own the code, keep upgrading**: `ui.lock.json` stores hashes; `ui diff` shows local edits vs upstream; `add` never clobbers your edits.
- **Budgeted**: every item has a gzip size budget enforced by `npm run size`.

## Components
| Item | Notes |
|---|---|
| `button`, `icon-button`, `button-group` | variants, sizes, `asChild`, CSS-only loading; icon button requires `label` |
| `toggle`, `toggle-group` | `aria-pressed`; single/multiple; roving focus, RTL-aware arrows |
| `dialog` | native `<dialog>` |
| `field`, `label`, `input`, `textarea`, `input-group` | Field wires label/description/error/invalid/disabled/required to any control; every control also works standalone and with react-hook-form `register` |
| `checkbox`, `switch`, `radio-group` | native inputs drawn with CSS (forms, keyboard, RTL, forced-colors for free); `indeterminate` supported |
| `password-input`, `number-input`, `slider` | NumberInput parses Persian/Arabic digits; Slider is a native range with a themed fill |
| `select` | custom listbox (WAI-ARIA select-only combobox): arrows, Home/End, PageUp/Down, type-to-find, groups, flip/shift positioning, native popover top layer |
| `popover` | non-modal popup dialog on a trigger: top layer, flip/shift, focus in and back, Escape + outside press (Escape never closes a surrounding Dialog) |
| `tooltip` | WCAG 1.4.13: dismissible (Escape), hoverable, persistent; hover delay + warm-up, keyboard focus, never on touch. Only `top`/`bottom` placement so far |
| `dropdown-menu` | WAI-ARIA menu button: items, checkbox/radio items, labels, separators, type-to-find, Escape/Tab return focus. No submenus yet |
| `alert`, `progress`, `spinner`, `empty-state` | Alert is static unless you opt into `live`; Progress omits `aria-valuenow` when indeterminate; Spinner label is a prop |
| `toast` | `toast()` / `toast.promise()` without a provider, one `<Toaster/>`; persistent live region, pauses on hover/focus/hidden tab, Escape + hotkey, top layer |
| `card` | header (title, description, action), content, footer; title level is a prop |
| `collapsible`, `accordion` | button + panel with a CSS-only height animation (grid rows 0fr→1fr); WAI-ARIA accordion (headings, aria-expanded, arrows/Home/End); single/multiple |
| `tabs` | WAI-ARIA tabs: selected tab is the tab stop, arrows/Home/End (RTL-aware), automatic or manual activation, pill or line, vertical |
| `breadcrumb`, `pagination` | landmarks with translatable labels; `getPaginationRange` (pure) + `PaginationNav` (buttons, or real links via `renderHref`) |
| `scroll-area`, `aspect-ratio`, `stepper` | ScrollArea is CSS only (native scrolling, thin scrollbar, scroll-driven edge fades); AspectRatio is the native property; Stepper is a real `<ol>` with `aria-current="step"` |
| `badge`, `avatar` (+group), `kbd`, `separator`, `skeleton`, `link` | |
| primitives | `slot`, `compose-refs`, `create-context`, `use-controllable-state`, `use-presence`, `use-roving-focus`, `visually-hidden`, `field-context`, `use-position`, `use-typeahead`, `use-outside-press` |

## Repo layout
```
src/                     the ONLY hand-written source (each item = meta.json + files)
  tokens/base/           design tokens, layer order, contrast + shape modes
  skins/<name>/          token-only skins (registry names keep the skin- prefix)
  primitives/<name>/     slot, use-position, use-roving-focus, ...
  components/<name>/     <name>.tsx (behaviour) + <name>.css (look) + meta.json
cli/  mcp/               the zero-dependency CLI and read-only MCP server (shipped)
registry/  docs/         GENERATED from src/, committed so CI can diff, shipped to npm
docs-app/                source of the static docs site (+ showcase/)
tooling/build|check/     build and verification scripts; tooling/lib/paths.mjs knows every path
tests/                   components/ (vitest), cli/ mcp/ docs-app/ (node:test), browser/ (real Chrome)
build/                   scratch output, gitignored: playground (CLI-installed copy), site, demo, quickstarts, shots
```
Rule of thumb: edit `src/`, run `npm run check`. Nothing outside `src/`, `docs-app/`, `cli/`, `mcp/`, `tests/`, `tooling/` is edited by hand.

| Command | What it does |
|---|---|
| `npm run build` | registry -> docs -> playground (real CLI install) -> quickstarts -> docs site |
| `npm run check` | build + typecheck + all tests + size budgets |
| `npm run check:css` | real-browser checks (contrast, shape, focus trap, top layer, site under strict CSP) |
| `npm run check:package` | packs and installs the real tarball in a clean project (release gate) |
| `npm run shots` / `build:showcase` | screenshots of every skin / a single-file live showcase in `build/` |

## Architecture
L0 tokens+skins (CSS) → L1 primitives (`slot`, `use-controllable-state`, `use-presence`, …) → L2/L3 components → L4 CLI+registry.
Patterns: compound components + context, controlled/uncontrolled hook, polymorphic `asChild`, skins as swappable strategy, manifest-driven registry.

## Requirements
React 18+ (uses `useId`), Node 18+ for the CLI. Browser baseline for native features (`<dialog>`, `:has`, `light-dark()`, `@starting-style`) must be confirmed against your target list; unsupported browsers lose animation/dark-mode auto-switch, not function.

## Docs, agents and MCP (generated from `meta.json`, zero dependencies)
- `npm run build:docs` → `docs/llms.txt`, `docs/llms-full.txt`, `docs/skill/SKILL.md` for coding agents.
- `npm run build:site` → `build/site/`: a static, relative-linked site (no inline code, strict-CSP friendly). Copy the folder to any host. Each documented item shows its Quickstart **live**, with a skin / theme / direction / shape toolbar that affects only the demo.
- `ui-mcp` (`mcp/server.mjs`): hand-written JSON-RPC over stdio, read-only tools `list_items`, `search_items`, `get_item`, `install_command`.
- A Quickstart is the `usage` field in `meta.json` (≤ 5 lines: `import` lines + one JSX expression). It is type-checked and rendered in tests, and shown on the item's docs page. Only 10 of the items have one so far (button, input, checkbox, dialog, popover, tooltip, dropdown-menu, select, tabs, toast).
- The CLI reads the registry bundled inside the npm package by default, so `npx @moeinmnia/ui add <item>` needs no hosting. A custom registry (local path or URL) can be set as `registry` in `ui.json`; every file is sha256-verified before anything is written, and file names that could escape the target folder are refused.
