// Server-side page templates for the static docs site. React escapes every string, so no innerHTML anywhere.
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

export interface ItemMeta {
  name: string; type: string; description: string; dependencies: string[]; files: string[];
  budget?: { gzipJs?: number; gzipCss?: number }; a11y?: string[]; usage?: string;
}

const TYPE_ORDER = ["component", "primitive", "skin", "style"] as const;
const TITLES: Record<string, string> = { component: "Components", primitive: "Primitives", skin: "Skins", style: "Styles" };
const SKINS = ["default", "violet", "glass", "soft", "brutal", "paper"];
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function Toolbar() {
  const group = (attr: string, label: string, values: string[]) => (
    <div role="group" aria-label={label} className="tb-group">
      <span className="tb-label">{label}</span>
      {values.map((v) => (
        <button key={v} type="button" className="tb-btn" data-attr={attr} data-value={v} aria-pressed={v === values[0]}>{v}</button>
      ))}
    </div>
  );
  // Needs JS: the wrapper carries only the hidden attribute; app.js removes it.
  return (
    <div data-toolbar hidden>
      <div className="toolbar">
        {group("data-ui-skin", "Skin", SKINS)}
        {group("data-ui-theme", "Theme", ["auto", "light", "dark"])}
        {group("dir", "Direction", ["ltr", "rtl"])}
        {group("data-ui-shape", "Shape", ["default", "sharp"])}
      </div>
    </div>
  );
}

function Layout({ title, current, items, children }: { title: string; current: string; items: ItemMeta[]; children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="stylesheet" href="ui.css" />
        <link rel="stylesheet" href="site.css" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <nav className="side" aria-label="Items">
          <a className="brand" href="index.html">@moeinmnia/ui</a>
          {TYPE_ORDER.map((t) => {
            const list = items.filter((i) => i.type === t);
            return list.length === 0 ? null : (
              <section key={t}>
                <h2>{TITLES[t]}</h2>
                <ul>{list.map((i) => <li key={i.name}><a href={`${i.name}.html`} aria-current={i.name === current ? "page" : undefined}>{i.name}</a></li>)}</ul>
              </section>
            );
          })}
        </nav>
        <main id="main">{children}</main>
        <script src="app.js" defer />
      </body>
    </html>
  );
}

const page = (el: React.ReactElement) => "<!doctype html>" + renderToStaticMarkup(el);

export function renderIndex(items: ItemMeta[]) {
  const documented = items.filter((i) => i.usage).length;
  return page(
    <Layout title="@moeinmnia/ui — documentation" current="" items={items}>
      <h1>@moeinmnia/ui</h1>
      <p className="lead">Zero-dependency, copy-in React components. Native-first, CSS-skinnable, accessible, RTL-ready.</p>
      <pre className="code"><code>npx @moeinmnia/ui init{"\n"}npx @moeinmnia/ui add button dialog</code></pre>
      <p>{items.length} items; {documented} have a live, tested Quickstart.</p>
      {TYPE_ORDER.map((t) => {
        const list = items.filter((i) => i.type === t);
        return list.length === 0 ? null : (
          <section key={t}>
            <h2>{TITLES[t]}</h2>
            <ul className="cards">
              {list.map((i) => (
                <li key={i.name}><a href={`${i.name}.html`}><strong>{i.name}</strong><span>{i.description}</span></a></li>
              ))}
            </ul>
          </section>
        );
      })}
    </Layout>
  );
}

export function renderItem(item: ItemMeta, items: ItemMeta[]) {
  const known = new Set(items.map((i) => i.name));
  return page(
    <Layout title={`${item.name} — @moeinmnia/ui`} current={item.name} items={items}>
      <p className="kind">{item.type}</p>
      <h1>{item.name}</h1>
      <p className="lead">{item.description}</p>
      <h2>Install</h2>
      <pre className="code"><code>npx @moeinmnia/ui add {item.name}</code></pre>
      <h2>Quickstart</h2>
      {item.usage ? (
        <>
          <Toolbar />
          <div className="stage" data-quickstart={item.name} />
          <pre className="code"><code>{item.usage}</code></pre>
        </>
      ) : (
        <p className="todo">Not documented yet — this item has no tested Quickstart.</p>
      )}
      {item.a11y?.length ? (<><h2>Accessibility</h2><ul>{item.a11y.map((a) => <li key={a}>{a}</li>)}</ul></>) : null}
      <h2>Size budget (gzip bytes)</h2>
      <p>JS {item.budget?.gzipJs ?? "–"} · CSS {item.budget?.gzipCss ?? "–"}</p>
      <h2>Files and dependencies</h2>
      <p>Copies: {item.files.join(", ")}</p>
      <p>Depends on: {item.dependencies.length === 0 ? "nothing" : item.dependencies.map((d, i) => (
        <React.Fragment key={d}>{i ? ", " : ""}{known.has(d) && NAME_RE.test(d) ? <a href={`${d}.html`}>{d}</a> : d}</React.Fragment>
      ))}</p>
    </Layout>
  );
}
