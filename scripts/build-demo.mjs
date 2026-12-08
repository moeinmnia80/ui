// Showcase page: the REAL installed css + the same markup the React components render.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ui = path.join(repo, "playground", "components", "ui");
const files = [
  "base.css", "skins/violet.css", "skins/soft.css", "skins/brutal.css", "skins/paper.css", "skins/glass.css",
  "button.css", "dialog.css", "badge.css", "separator.css", "skeleton.css", "kbd.css", "link.css", "button-group.css",
  "avatar.css", "toggle.css", "toggle-group.css", "label.css", "field.css", "input.css", "textarea.css", "input-group.css",
  "checkbox.css", "switch.css", "radio-group.css", "slider.css", "select.css", "alert.css", "progress.css", "spinner.css",
  "empty-state.css", "toast.css", "card.css", "collapsible.css", "accordion.css", "tabs.css", "breadcrumb.css", "pagination.css", "scroll-area.css", "aspect-ratio.css", "stepper.css",
];
const css = (await Promise.all(files.map((f) => readFile(path.join(ui, f), "utf8")))).join("\n");

const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
const ICON = {
  info: "M12 8h.01M11 12h1v4h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  ok: "M8 12.5l3 3 5-6M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  warn: "M12 9v4M12 17h.01M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z",
  err: "M12 8v5M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  x: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  box: "M3 7h18M5 7l1 12h12l1-12M9 7V4h6v3",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  arrow: "M5 12h14M13 6l6 6-6 6",
};
const btn = (v, s = "md", label = v, extra = "") => `<button type="button" data-ui="button" data-variant="${v}" data-size="${s}" ${extra}>${label}</button>`;
const panel = (title, body, cls = "") => `<section class="panel ${cls}"><h2>${title}</h2>${body}</section>`;
const alert = (v, icon, title, desc = "", extra = "", dismiss = false) =>
  `<div data-ui="alert" data-variant="${v}" ${extra}><span data-ui="alert-icon" aria-hidden="true">${svg(icon)}</span><div data-ui="alert-body"><div data-ui="alert-title">${title}</div>${desc ? `<div data-ui="alert-description">${desc}</div>` : ""}</div>${dismiss ? `<button type="button" data-ui="alert-dismiss" aria-label="Dismiss">${svg(ICON.x)}</button>` : ""}</div>`;
const toast = (v, icon, title, desc = "", action = "") =>
  `<div data-ui="toast" data-variant="${v}" data-state="open" style="position:static"><span data-ui="toast-icon" aria-hidden="true">${icon === "spin" ? `<span data-ui="spinner" data-size="sm"></span>` : svg(icon)}</span><div data-ui="toast-body"><div data-ui="toast-title">${title}</div>${desc ? `<div data-ui="toast-description">${desc}</div>` : ""}</div>${action}<button type="button" data-ui="toast-close" aria-label="Close">${svg(ICON.x)}</button></div>`;
const check = (id, label, extra = "") => `<div data-ui="field" data-orientation="horizontal"><input data-ui="checkbox" id="${id}" type="checkbox" ${extra}><label data-ui="label" for="${id}">${label}</label></div>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@moeinmnia/ui</title>
<style>${css}
*{box-sizing:border-box}
body{position:relative;margin:0;min-height:100dvh;background:var(--ui-canvas);color:var(--ui-fg);font-family:var(--ui-font);-webkit-font-smoothing:antialiased}
.blobs{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
.blobs i{position:absolute;border-radius:50%;filter:blur(90px);opacity:.28}
.blobs i:nth-child(1){inset-block-start:-12%;inset-inline-start:-6%;inline-size:46vw;block-size:46vw;background:oklch(.7 .2 285)}
.blobs i:nth-child(2){inset-block-start:30%;inset-inline-end:-10%;inline-size:40vw;block-size:40vw;background:oklch(.74 .17 330)}
.blobs i:nth-child(3){inset-block-end:-18%;inset-inline-start:30%;inline-size:44vw;block-size:44vw;background:oklch(.76 .15 220)}
:root:not([data-ui-skin]) .blobs,[data-ui-skin=soft] .blobs,[data-ui-skin=paper] .blobs{display:none}
[data-ui-skin=violet] .blobs i{opacity:.16}
[data-ui-skin=brutal] .blobs{display:none}
[data-ui-skin=glass] .blobs i{opacity:.95;filter:blur(70px)}
[data-ui-skin=glass] .blobs i:nth-child(1){background:oklch(.72 .24 285)}[data-ui-skin=glass] .blobs i:nth-child(2){background:oklch(.78 .22 340)}[data-ui-skin=glass] .blobs i:nth-child(3){background:oklch(.8 .16 200)}
.wrap{max-inline-size:76rem;margin-inline:auto;padding:2.5rem 1.5rem 5rem}
header.top{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1.5rem;margin-block-end:2rem}
.brand{display:flex;align-items:center;gap:.875rem}
.logo{display:grid;place-items:center;inline-size:2.75rem;block-size:2.75rem;border-radius:var(--ui-radius-lg);background:var(--ui-accent-image);color:var(--ui-accent-fg);font-weight:800;font-size:1.25rem;box-shadow:var(--ui-highlight),var(--ui-shadow-md);border:var(--ui-border-w) solid var(--ui-control-border)}
.brand h1{margin:0;font-size:1.5rem;letter-spacing:-.03em;line-height:1.1}
.brand p{margin:.2rem 0 0;color:var(--ui-muted-fg);font-size:.875rem}
.controls{display:flex;flex-wrap:wrap;gap:.75rem}
.seg{display:inline-flex;padding:.1875rem;gap:.125rem;border-radius:var(--ui-radius-lg);background:var(--ui-muted);-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur)}
.seg button{border:0;background:transparent;color:var(--ui-muted-fg);font:inherit;font-size:.8125rem;font-weight:var(--ui-font-weight);padding:.4375rem .75rem;border-radius:calc(var(--ui-radius-lg) - .125rem);cursor:pointer;transition:background-color var(--ui-duration),color var(--ui-duration)}
.seg button:hover{color:var(--ui-fg)}
.seg button[aria-pressed=true]{background:var(--ui-raised);color:var(--ui-fg);box-shadow:var(--ui-shadow-xs),0 0 0 var(--ui-border-w) var(--ui-border)}
.grid{columns:21rem 3;column-gap:1.25rem}
.panel{display:grid;gap:1rem;break-inside:avoid;margin-block-end:1.25rem;padding:1.375rem;border:var(--ui-border-w) solid var(--ui-border);border-radius:var(--ui-radius-xl);background:var(--ui-raised);box-shadow:var(--ui-edge),var(--ui-shadow-sm);-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur)}
.panel h2{margin:0;font-size:.6875rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--ui-muted-fg)}
.row{display:flex;flex-wrap:wrap;gap:.625rem;align-items:center}
.stack{display:grid;gap:.875rem}
.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
@media(max-width:36rem){.two{grid-template-columns:1fr}}
</style></head>
<body>
<div class="blobs" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="wrap">
<header class="top">
  <div class="brand"><div class="logo">M</div><div><h1><bdi dir="ltr">@moeinmnia/ui</bdi></h1><p>Zero-dependency · native-first · skinnable with one attribute</p></div></div>
  <div class="controls">
    <div class="seg" role="group" aria-label="Skin" id="skins"><button aria-pressed="true" data-v="">default</button><button aria-pressed="false" data-v="violet">violet</button><button aria-pressed="false" data-v="glass">glass</button><button aria-pressed="false" data-v="soft">soft</button><button aria-pressed="false" data-v="brutal">brutal</button><button aria-pressed="false" data-v="paper">paper</button></div>
    <div class="seg" role="group" aria-label="Theme" id="themes"><button aria-pressed="true" data-v="">auto</button><button aria-pressed="false" data-v="light">light</button><button aria-pressed="false" data-v="dark">dark</button></div>
    <div class="seg" role="group" aria-label="Shape" id="shapes"><button aria-pressed="true" data-v="">default</button><button aria-pressed="false" data-v="sharp">sharp</button></div>
    <div class="seg" role="group" aria-label="Direction" id="dirs"><button aria-pressed="true" data-v="ltr">LTR</button><button aria-pressed="false" data-v="rtl">RTL</button></div>
  </div>
</header>

<div class="grid">
${panel("Buttons", `
  <div class="row">${["default", "secondary", "outline", "ghost", "destructive", "link"].map((v) => btn(v, "md", v)).join("")}</div>
  <div class="row">${btn("default", "sm", "Small")}${btn("default", "md", "Medium")}${btn("default", "lg", "Large")}${btn("outline", "icon", svg(ICON.plus), 'aria-label="Add"')}${btn("secondary", "icon", svg(ICON.search), 'aria-label="Search"')}</div>
  <div class="row">${btn("default", "md", "Saving", 'data-loading aria-busy="true" aria-disabled="true"')}${btn("outline", "md", "Disabled", "disabled")}${btn("default", "md", `Continue ${svg(ICON.arrow)}`)}</div>
  <div class="row"><div role="group" aria-label="View" data-ui="button-group" data-orientation="horizontal">${btn("outline", "md", "Day")}${btn("outline", "md", "Week")}${btn("outline", "md", "Month")}</div></div>`)}

${panel("Badges · keys · links", `
  <div class="row"><span data-ui="badge" data-variant="default">New</span><span data-ui="badge" data-variant="soft">Soft</span><span data-ui="badge" data-variant="secondary">Draft</span><span data-ui="badge" data-variant="outline">v0.1</span></div>
  <div class="row"><span data-ui="badge" data-variant="success">Active</span><span data-ui="badge" data-variant="warning">Pending</span><span data-ui="badge" data-variant="info">Beta</span><span data-ui="badge" data-variant="destructive">Failed</span></div>
  <div class="row"><span>Search</span><kbd data-ui="kbd">⌘</kbd><kbd data-ui="kbd">K</kbd><span style="margin-inline-start:.75rem"></span><a data-ui="link" href="#">Documentation</a><a data-ui="link" data-variant="muted" href="#">Changelog</a></div>
  <div data-ui="separator" data-orientation="horizontal" role="none"></div>
  <div class="row"><div role="group" aria-label="Team" data-ui="avatar-group"><span data-ui="avatar"><span data-ui="avatar-fallback">MM</span></span><span data-ui="avatar"><span data-ui="avatar-fallback">AB</span></span><span data-ui="avatar"><span data-ui="avatar-fallback">KD</span></span><span data-ui="avatar"><span data-ui="avatar-fallback">+3</span></span></div>
  <span data-ui="avatar" data-size="sm"><span data-ui="avatar-fallback">S</span></span><span data-ui="avatar" data-size="lg"><span data-ui="avatar-fallback">LG</span></span></div>
  <div class="row"><div role="group" aria-label="Align" data-ui="toggle-group" data-orientation="horizontal" id="align">
    <button type="button" data-ui="toggle" data-variant="outline" data-size="md" data-state="on" aria-pressed="true">Left</button><button type="button" data-ui="toggle" data-variant="outline" data-size="md" data-state="off" aria-pressed="false">Center</button><button type="button" data-ui="toggle" data-variant="outline" data-size="md" data-state="off" aria-pressed="false">Right</button></div></div>`)}

${panel("Form fields", `<div class="stack">
  <div data-ui="field" data-orientation="vertical"><label data-ui="label" for="e1" data-required>Email</label><div data-ui="input-group"><div data-ui="input-group-addon">${svg(ICON.mail)}</div><input data-ui="input" id="e1" type="email" placeholder="you@example.com" aria-describedby="e1d"></div><p data-ui="field-description" id="e1d">We never share it.</p></div>
  <div data-ui="field" data-invalid><label data-ui="label" for="e2">Username</label><input data-ui="input" data-size="md" id="e2" value="ab" aria-invalid="true" aria-describedby="e2e"><p data-ui="field-error" id="e2e" role="alert">At least 3 characters.</p></div>
  <div data-ui="field"><label data-ui="label" for="a1">Amount</label><div data-ui="input-group"><div data-ui="input-group-addon">$</div><input data-ui="input" id="a1" inputmode="decimal" placeholder="0.00"><div data-ui="input-group-addon">USD</div></div></div>
  <div data-ui="field"><label data-ui="label" for="p1">Password</label><div data-ui="input-group"><input data-ui="input" id="p1" type="password" value="secret123"><div data-ui="input-group-addon"><button type="button" data-ui="input-group-button" id="pw" aria-label="Show password" aria-pressed="false">${svg("M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z")}</button></div></div></div>
  <div data-ui="field"><label data-ui="label" for="t1">Bio</label><textarea data-ui="textarea" id="t1" placeholder="Tell us about yourself"></textarea></div></div>`)}

${panel("Controls", `<div class="stack">
  <div class="two">${check("c1", "Checked", "checked")}${check("c2", "Unchecked")}${check("c3", "Mixed")}${check("c4", "Disabled", "disabled")}</div>
  <div role="radiogroup" aria-label="Plan" data-ui="radio-group" data-orientation="horizontal">
    <div data-ui="field" data-orientation="horizontal"><input data-ui="radio" id="r1" type="radio" name="plan" checked><label data-ui="label" for="r1">Free</label></div>
    <div data-ui="field" data-orientation="horizontal"><input data-ui="radio" id="r2" type="radio" name="plan"><label data-ui="label" for="r2">Pro</label></div>
    <div data-ui="field" data-orientation="horizontal"><input data-ui="radio" id="r3" type="radio" name="plan" disabled><label data-ui="label" for="r3" data-disabled>Team</label></div></div>
  <div class="row" style="gap:1.5rem"><div data-ui="field" data-orientation="horizontal"><input data-ui="switch" id="sw" type="checkbox" role="switch" data-size="md" checked><label data-ui="label" for="sw">Notifications</label></div>
  <div data-ui="field" data-orientation="horizontal"><input data-ui="switch" id="sw2" type="checkbox" role="switch" data-size="md"><label data-ui="label" for="sw2">Sync</label></div></div>
  <div data-ui="field"><label data-ui="label" for="s1">Volume <output id="vol" style="color:var(--ui-muted-fg)">40</output></label><input data-ui="slider" id="s1" type="range" min="0" max="100" value="40" style="--_pct:40%"></div>
  <div data-ui="field"><label data-ui="label" id="sl">Role</label>
    <button type="button" role="combobox" data-ui="select-trigger" data-size="md" data-state="closed" aria-expanded="false" aria-labelledby="sl"><span data-ui="select-value" data-placeholder>Pick a role</span><svg data-ui="select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    <div role="listbox" aria-label="Roles" data-ui="select-content" data-state="open" style="position:static;opacity:1;transform:none;min-inline-size:0;margin-block-start:.375rem">
      <div data-ui="select-label">Team</div>
      <div role="option" data-ui="select-item" aria-selected="false"><span data-ui="select-item-text">Designer</span></div>
      <div role="option" data-ui="select-item" data-highlighted aria-selected="false"><span data-ui="select-item-text">Engineer</span></div>
      <div role="option" data-ui="select-item" aria-selected="true"><span data-ui="select-item-text">Product manager</span><svg data-ui="select-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></div>
      <div data-ui="select-separator" aria-hidden="true"></div>
      <div role="option" data-ui="select-item" aria-disabled="true" aria-selected="false"><span data-ui="select-item-text">Owner (disabled)</span></div></div></div></div>`)}

${panel("Feedback", `<div class="stack">
  ${alert("info", ICON.info, "Heads up", "A new version is available.")}
  ${alert("success", ICON.ok, "Changes saved")}
  ${alert("warning", ICON.warn, "Storage almost full", "You have used 92% of your plan.")}
  ${alert("destructive", ICON.err, "Payment failed", "Check your card details and try again.", 'role="alert"', true)}
  <div data-ui="progress" role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="100" aria-valuenow="64" data-size="md" data-state="loading" style="--_pct:64%"><div data-ui="progress-bar"></div></div>
  <div data-ui="progress" role="progressbar" aria-label="Working" data-size="sm" data-state="indeterminate"><div data-ui="progress-bar"></div></div>
  <div class="row" style="gap:1rem"><span data-ui="spinner" data-size="sm" aria-hidden="true"></span><span data-ui="spinner" data-size="md" aria-hidden="true"></span><span data-ui="spinner" data-size="lg" aria-hidden="true"></span>
  <div style="display:flex;gap:.75rem;align-items:center;margin-inline-start:auto"><div data-ui="skeleton" data-shape="circle" style="inline-size:2.5rem"></div><div style="display:grid;gap:.5rem"><div data-ui="skeleton" style="inline-size:8rem;block-size:.75rem"></div><div data-ui="skeleton" style="inline-size:5rem;block-size:.75rem"></div></div></div></div></div>`)}

${panel("Card · accordion · collapsible", `<div class="stack">
  <div data-ui="card" data-testid="card">
    <div data-ui="card-header"><div data-ui="card-title">Team plan</div><p data-ui="card-description">Billed monthly. Cancel anytime.</p><div data-ui="card-action"><span data-ui="badge" data-variant="success">Active</span></div></div>
    <div data-ui="card-content"><div class="stack" style="gap:.5rem"><div class="row" style="justify-content:space-between"><span style="color:var(--ui-muted-fg)">Seats</span><strong>12 / 20</strong></div><div data-ui="progress" role="progressbar" aria-label="Seats used" aria-valuemin="0" aria-valuemax="20" aria-valuenow="12" data-size="md" data-state="loading" style="--_pct:60%"><div data-ui="progress-bar"></div></div></div></div>
    <div data-ui="card-footer">${btn("default", "sm", "Manage plan")}${btn("ghost", "sm", "View invoices")}</div>
  </div>

  <div data-ui="accordion" id="faq">
    <div data-ui="accordion-item" data-state="open"><h3 data-ui="accordion-header"><button type="button" data-ui="accordion-trigger" data-state="open" aria-expanded="true" aria-controls="fa1">Is it accessible?<svg data-ui="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h3><div id="fa1" data-ui="collapsible-content" data-state="open"><div data-ui="collapsible-inner"><div data-ui="accordion-body">Yes. It follows the WAI-ARIA accordion pattern: headings, buttons, <a data-ui="link" href="#">arrow-key navigation</a>.</div></div></div></div>
    <div data-ui="accordion-item" data-state="closed"><h3 data-ui="accordion-header"><button type="button" data-ui="accordion-trigger" data-state="closed" aria-expanded="false" aria-controls="fa2">Is it styled?<svg data-ui="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h3><div id="fa2" data-ui="collapsible-content" data-state="closed"><div data-ui="collapsible-inner"><div data-ui="accordion-body">Yes, with tokens: switch the skin attribute and everything follows. <a data-ui="link" href="#" id="hidden-link">Hidden while closed</a></div></div></div></div>
    <div data-ui="accordion-item" data-state="closed"><h3 data-ui="accordion-header"><button type="button" data-ui="accordion-trigger" data-state="closed" aria-expanded="false" aria-controls="fa3">Does it animate?<svg data-ui="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h3><div id="fa3" data-ui="collapsible-content" data-state="closed"><div data-ui="collapsible-inner"><div data-ui="accordion-body">With CSS only: the height goes from 0fr to 1fr, and reduced motion turns it off.</div></div></div></div>
  </div>

  <div data-ui="collapsible" data-state="closed" id="adv">
    <div class="row" style="justify-content:space-between"><strong style="font-size:.875rem">Advanced options</strong><button type="button" data-ui="button" data-variant="ghost" data-size="sm" data-collapsible-trigger aria-expanded="false" aria-controls="advc">Show</button></div>
    <div id="advc" data-ui="collapsible-content" data-state="closed"><div data-ui="collapsible-inner"><div style="padding-block-start:.75rem;font-size:.875rem;color:var(--ui-muted-fg)">Only people who need these ever see them.</div></div></div>
  </div></div>`)}

${panel("Navigation", `<div class="stack">
  <nav aria-label="Breadcrumb" data-ui="breadcrumb"><ol data-ui="breadcrumb-list">
    <li data-ui="breadcrumb-item"><a data-ui="breadcrumb-link" href="#">Home</a></li><li role="presentation" aria-hidden="true" data-ui="breadcrumb-separator">${svg("M9 6l6 6-6 6")}</li>
    <li data-ui="breadcrumb-item"><span data-ui="breadcrumb-ellipsis"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></span></li><li role="presentation" aria-hidden="true" data-ui="breadcrumb-separator">${svg("M9 6l6 6-6 6")}</li>
    <li data-ui="breadcrumb-item"><a data-ui="breadcrumb-link" href="#">Components</a></li><li role="presentation" aria-hidden="true" data-ui="breadcrumb-separator">${svg("M9 6l6 6-6 6")}</li>
    <li data-ui="breadcrumb-item"><span data-ui="breadcrumb-page" aria-current="page">Tabs</span></li></ol></nav>

  <div data-ui="tabs" data-orientation="horizontal" id="tabs1">
    <div role="tablist" aria-label="Account" data-ui="tabs-list" data-variant="pill" data-orientation="horizontal">
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="active" aria-selected="true" data-for="p1">Profile</button>
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="inactive" aria-selected="false" data-for="p2">Billing</button>
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="inactive" aria-selected="false" data-for="p3">Team</button></div>
    <div role="tabpanel" id="p1" data-ui="tabs-content" data-state="active" tabindex="0">Manage your name, avatar and public details.</div>
    <div role="tabpanel" id="p2" data-ui="tabs-content" data-state="inactive" tabindex="0" hidden>Invoices, payment methods and the current plan.</div>
    <div role="tabpanel" id="p3" data-ui="tabs-content" data-state="inactive" tabindex="0" hidden>Invite people and set their roles.</div></div>

  <div data-ui="tabs" data-orientation="horizontal" id="tabs2">
    <div role="tablist" aria-label="Sections" data-ui="tabs-list" data-variant="line" data-orientation="horizontal" style="align-self:stretch">
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="active" aria-selected="true" data-for="q1">Overview</button>
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="inactive" aria-selected="false" data-for="q2">Activity</button>
      <button role="tab" type="button" data-ui="tabs-trigger" data-state="inactive" aria-selected="false" data-for="q3">Settings</button></div>
    <div role="tabpanel" id="q1" data-ui="tabs-content" data-state="active" tabindex="0">Line variant: underlined, great for page sections.</div>
    <div role="tabpanel" id="q2" data-ui="tabs-content" data-state="inactive" tabindex="0" hidden>Recent activity.</div>
    <div role="tabpanel" id="q3" data-ui="tabs-content" data-state="inactive" tabindex="0" hidden>Settings.</div></div>

  <nav aria-label="Pagination" data-ui="pagination"><ul data-ui="pagination-content">
    <li><a data-ui="pagination-link" data-direction="previous" href="#"><svg data-ui="pagination-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Previous</span></a></li>
    <li><a data-ui="pagination-link" href="#">1</a></li><li><span data-ui="pagination-ellipsis"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></span></li>
    <li><a data-ui="pagination-link" href="#">4</a></li><li><a data-ui="pagination-link" data-active aria-current="page" href="#">5</a></li><li><a data-ui="pagination-link" href="#">6</a></li>
    <li><span data-ui="pagination-ellipsis"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></span></li><li><a data-ui="pagination-link" href="#">20</a></li>
    <li><a data-ui="pagination-link" data-direction="next" href="#"><span>Next</span><svg data-ui="pagination-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></li></ul></nav></div>`)}

${panel("Layout", `<div class="stack">
  <ol data-ui="stepper" data-orientation="horizontal" aria-label="Checkout">
    <li data-ui="stepper-item" data-status="complete"><div data-ui="stepper-trigger"><span data-ui="stepper-marker" aria-hidden="true">${svg("M5 12l5 5L20 7")}</span><span data-ui="stepper-text"><span data-ui="stepper-title">Account</span><span data-ui="stepper-description">Details</span></span></div></li>
    <li data-ui="stepper-item" data-status="current" aria-current="step"><div data-ui="stepper-trigger"><span data-ui="stepper-marker" aria-hidden="true">2</span><span data-ui="stepper-text"><span data-ui="stepper-title">Shipping</span><span data-ui="stepper-description">Address</span></span></div></li>
    <li data-ui="stepper-item" data-status="upcoming"><div data-ui="stepper-trigger"><span data-ui="stepper-marker" aria-hidden="true">3</span><span data-ui="stepper-text"><span data-ui="stepper-title">Payment</span><span data-ui="stepper-description">Card</span></span></div></li></ol>

  <div class="two" style="align-items:start">
    <div data-ui="aspect-ratio" id="ar1" data-fit="cover" style="aspect-ratio:1.7777777777777777;background:linear-gradient(135deg,var(--ui-accent-soft),var(--ui-muted))"><div style="display:grid;place-items:center;block-size:100%;color:var(--ui-muted-fg);font-size:.8125rem">16 : 9</div></div>
    <div data-ui="aspect-ratio" data-fit="cover" style="aspect-ratio:1;background:linear-gradient(135deg,var(--ui-muted),var(--ui-accent-soft))"><div style="display:grid;place-items:center;block-size:100%;color:var(--ui-muted-fg);font-size:.8125rem">1 : 1</div></div>
  </div>

  <div data-ui="scroll-area" id="sa1" data-orientation="vertical" data-fade role="region" aria-label="Changelog" tabindex="0" style="block-size:9rem;border:1px solid var(--ui-border)">
    <div style="padding:.75rem;display:grid;gap:.5rem;font-size:.875rem">${Array.from({ length: 14 }, (_, i) => `<div style="display:flex;justify-content:space-between"><span>Release 1.${14 - i}.0</span><span style="color:var(--ui-muted-fg)">${i + 1}d ago</span></div>`).join("")}</div></div>
</div>`)}

${panel("Toasts · dialog · empty state", `<div class="stack">
  ${toast("success", ICON.ok, "Saved", "All changes stored.")}
  ${toast("error", ICON.err, "Upload failed", "", '<button type="button" data-ui="toast-action">Retry</button>')}
  ${toast("loading", "spin", "Syncing…")}
  <div class="row">${btn("default", "md", "Open dialog", 'id="open"')}</div>
  <div data-ui="empty-state"><div data-ui="empty-state-icon" aria-hidden="true">${svg(ICON.box)}</div><h3 data-ui="empty-state-title">No projects yet</h3><p data-ui="empty-state-description">Create your first project to get started. It only takes a minute.</p><div data-ui="empty-state-actions">${btn("default", "md", "New project")}${btn("outline", "md", "Import")}</div></div></div>`)}
</div></div>

<dialog data-ui="dialog" id="dlg" aria-labelledby="t" aria-describedby="d">
  <div data-ui="dialog-body">
    <div data-ui="dialog-header"><h2 data-ui="dialog-title" id="t">Delete project</h2><p data-ui="dialog-description" id="d">This cannot be undone. Press Esc, click the backdrop, or Tab around: focus stays inside.</p></div>
    <input data-ui="input" aria-label="Type the name to confirm" placeholder="Type the project name">
    <div data-ui="dialog-footer">${btn("outline", "md", "Cancel", "data-close")}${btn("destructive", "md", "Delete", "data-close")}</div>
    <button type="button" data-ui="dialog-x" aria-label="Close" data-close>${svg(ICON.x)}</button>
  </div>
</dialog>
<script>
const root=document.documentElement,$=(s)=>document.querySelector(s);
function seg(id,fn){const el=$(id);el.addEventListener("click",(e)=>{const b=e.target.closest("button");if(!b)return;el.querySelectorAll("button").forEach((x)=>x.setAttribute("aria-pressed",x===b));fn(b.dataset.v)})}
seg("#skins",(v)=>v?root.setAttribute("data-ui-skin",v):root.removeAttribute("data-ui-skin"));
seg("#themes",(v)=>v?root.setAttribute("data-ui-theme",v):root.removeAttribute("data-ui-theme"));
seg("#dirs",(v)=>root.setAttribute("dir",v));
seg("#shapes",(v)=>v?root.setAttribute("data-ui-shape",v):root.removeAttribute("data-ui-shape"));
document.querySelectorAll("#align [data-ui=toggle]").forEach((t,_,all)=>t.onclick=()=>all.forEach((o)=>{const on=o===t;o.setAttribute("aria-pressed",on);o.dataset.state=on?"on":"off"}));
document.getElementById("c3").indeterminate=true;
const sl=$("#s1");sl.oninput=()=>{sl.style.setProperty("--_pct",(sl.value-sl.min)/(sl.max-sl.min)*100+"%");$("#vol").textContent=sl.value};
const pw=$("#pw");pw.onclick=()=>{const i=$("#p1"),on=i.type==="password";i.type=on?"text":"password";pw.setAttribute("aria-pressed",on)};

function setItem(item,open){const t=item.querySelector("[data-ui=accordion-trigger]"),c=item.querySelector("[data-ui=collapsible-content]");item.dataset.state=c.dataset.state=t.dataset.state=open?"open":"closed";t.setAttribute("aria-expanded",open)}
document.querySelectorAll("#faq [data-ui=accordion-trigger]").forEach((t)=>t.addEventListener("click",()=>{const item=t.closest("[data-ui=accordion-item]"),opening=item.dataset.state!=="open";document.querySelectorAll("#faq [data-ui=accordion-item]").forEach((i)=>setItem(i,i===item&&opening))}));
const adv=$("#adv");adv.querySelector("[data-collapsible-trigger]").onclick=(e)=>{const open=adv.dataset.state!=="open";adv.dataset.state=open?"open":"closed";adv.querySelector("[data-ui=collapsible-content]").dataset.state=open?"open":"closed";e.currentTarget.setAttribute("aria-expanded",open);e.currentTarget.textContent=open?"Hide":"Show"};

document.querySelectorAll("[data-ui=tabs]").forEach((tabs)=>{const trig=[...tabs.querySelectorAll("[role=tab]")];trig.forEach((t)=>t.addEventListener("click",()=>{trig.forEach((o)=>{const on=o===t;o.setAttribute("aria-selected",on);o.dataset.state=on?"active":"inactive";const p=tabs.querySelector("#"+o.dataset.for);p.hidden=!on;p.dataset.state=on?"active":"inactive"})}))});
const dlg=$("#dlg");$("#open").onclick=()=>dlg.showModal();
dlg.querySelectorAll("[data-close]").forEach((b)=>b.onclick=()=>dlg.close());
let down=false;dlg.onpointerdown=(e)=>down=e.target===dlg;dlg.onclick=(e)=>{if(down&&e.target===dlg)dlg.close();down=false};
</script></body></html>`;

await mkdir(path.join(repo, "demo"), { recursive: true });
await writeFile(path.join(repo, "demo", "index.html"), html);
console.log("demo/index.html written");
