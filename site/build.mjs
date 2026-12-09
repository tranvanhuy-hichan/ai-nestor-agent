import { cp, mkdir, rm, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { locales, galleryFiles, icons, repo, releases } from "./content.mjs";

const root = new URL("./", import.meta.url);
const output = new URL("./dist/", root);
const docs = new URL("../docs/assets/", root);
const site = new URL(process.env.SITE_URL ?? "https://tranvanhuy-hichan.github.io/ai-nestor-agent/");
if (site.protocol !== "https:" || site.search || site.hash || site.username || site.password) {
  throw new Error("SITE_URL must be a public HTTPS site address.");
}
if (!site.pathname.endsWith("/")) site.pathname += "/";
const absolute = (relative) => new URL(relative, site).href;
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rich = (value) => esc(value).replace(/`([^`]+)`/g, "<code>$1</code>");
const icon = (name) => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

const shotDir = (t) => (t.lang === "vi" ? "shots/vi/" : "shots/en/");
const img = (src, alt, eager = false) => `<img src="${src}" alt="${esc(alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const zoomLink = (t, src, title, alt, inner) => `<a class="zoom" href="${src}" data-zoom data-image-title="${esc(title)}" data-image-alt="${esc(alt)}" aria-label="${esc(t.ui.zoom)}: ${esc(title)}">${inner}</a>`;

function layout(t, { route, title, description, body, notFound = false, crumbs = [], isHome = false, graphExtra = [], image = "social-preview.png" }) {
  const depth = notFound ? 0 : (t.dir ? 1 : 0) + route.split("/").filter(Boolean).length;
  const prefix = notFound ? site.pathname : "../".repeat(depth) || "./";
  const home = prefix + t.dir;
  const canonical = absolute(t.dir + route);
  const other = locales[t.lang === "en" ? "vi" : "en"];
  const alternates = notFound ? "" : `
<link rel="alternate" hreflang="${t.lang}" href="${canonical}">
<link rel="alternate" hreflang="${other.lang}" href="${absolute(other.dir + route)}">`;
  const meta = notFound ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${canonical}">${alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nestor Agent">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${absolute(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${absolute(image)}">`;
  const graph = [];
  if (isHome) {
    graph.push({ "@type": "SoftwareApplication", name: "Nestor Agent", applicationCategory: "ProductivityApplication", operatingSystem: "Linux, Windows, macOS", inLanguage: t.lang, url: canonical, description, license: "https://www.gnu.org/licenses/agpl-3.0.html", downloadUrl: releases, screenshot: absolute(shotDir(t) + "02-chat.png"), offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, featureList: t.features.map((f) => f.name + ": " + f.summary) });
    graph.push({ "@type": "FAQPage", mainEntity: t.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/`/g, "") } })) });
  } else if (!notFound) {
    graph.push({ "@type": "WebPage", name: title, description, url: canonical, inLanguage: t.lang, isPartOf: { "@type": "WebSite", name: "Nestor Agent", url: absolute(t.dir) } });
    if (crumbs.length) graph.push({ "@type": "BreadcrumbList", itemListElement: [[t.ui.home, ""], ...crumbs].map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(t.dir + href) })) });
  }
  const structured = JSON.stringify({ "@context": "https://schema.org", "@graph": [...graph, ...graphExtra] }).replace(/</g, "\\u003c");
  const link = (id, label) => `<a href="${isHome ? "" : home}#${id}">${esc(label)}</a>`;
  const items = t.ui.nav.map(([id, label]) => link(id, label)).join("") + `<a href="${home}screenshots/">${esc(t.ui.screenshotsNav)}</a>`;
  const switcher = `<a class="lang" href="${notFound ? site.pathname + other.dir : prefix + other.dir + route}" hreflang="${other.lang}" lang="${other.lang}">${esc(t.other)}</a>`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0f1117">
<link rel="icon" href="${prefix}logo.png" type="image/png">
<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(!t){t=window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-theme',t)})()</script>
<link rel="stylesheet" href="${prefix}styles.css">
${meta}
${notFound ? "" : `<script src="${prefix}site.js" defer></script>
<script type="application/ld+json">${structured}</script>`}
</head>
<body>
<a class="skip" href="#top">${esc(t.ui.skip)}</a>
<header class="nav"><div class="wrap">
  <a class="brand" href="${home}" aria-label="${esc(t.ui.brandAria)}"><img src="${prefix}logo.png" alt="" width="26" height="26"><span>Nestor <span>Agent</span></span></a>
  <nav class="main" aria-label="${esc(t.ui.navAria)}">${items}</nav>
  ${switcher}
  <button class="theme-toggle" id="themeToggle" type="button" aria-label="${esc(t.ui.toggleTheme)}" title="${esc(t.ui.toggleTheme)}"><span class="sun">☀</span><span class="moon">☾</span></button>
  <a class="btn sm" href="${releases}">${esc(t.ui.cta)}</a>
</div>
<div class="navbar-mobile"><div class="wrap">${items}</div></div></header>
<main id="top">${body}</main>
${notFound ? "" : `<dialog id="image-viewer" class="viewer" aria-labelledby="image-viewer-title">
  <div class="bar"><strong id="image-viewer-title">Nestor Agent</strong><form method="dialog"><button type="submit" autofocus>${esc(t.ui.close)}</button></form></div>
  <img width="1440" height="900" alt="">
</dialog>`}
<footer><div class="wrap">
  <div><b style="color:var(--text)">Nestor Agent</b><br>${esc(t.ui.footerBlurb)}</div>
  <nav aria-label="${esc(t.ui.footerAria)}"><a href="${home}screenshots/">${esc(t.ui.screenshotsNav)}</a><a href="${home}install/">${esc(t.ui.installNav)}</a><a href="${home}compare/">${esc(t.compare.title)}</a><a href="${esc(t.docsHref)}">${esc(t.ui.docs)}</a><a href="${repo}">${esc(t.ui.github)}</a></nav>
</div></footer>
</body>
</html>`;
}

const steps = (list) => `<ol class="steps">${list.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${rich(p)}</p></li>`).join("\n")}</ol>`;
const featureShot = (t, f, prefix, eager = false) => { const src = prefix + shotDir(t) + f.shot + ".png"; return `<figure class="shot in">${zoomLink(t, src, f.name, f.alt, img(src, f.alt, eager))}<figcaption style="padding:0 14px 12px">${esc(f.name)}</figcaption></figure>`; };
function galleryGrid(t, files, prefix) {
  return `<div class="gallery${files.length === 4 ? " four" : ""}">${files.map((file) => {
    const [title, caption] = t.gallery[file];
    const src = prefix + shotDir(t) + file + ".png";
    const alt = title + ". " + caption;
    return `<figure>${zoomLink(t, src, title, alt, img(src, alt))}<figcaption><b>${esc(title)}</b>${esc(caption)}</figcaption></figure>`;
  }).join("\n")}</div>`;
}
function pageHero(title, lead, extra = "") { return `<div class="hero sub-hero"><div class="wrap"><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p>${extra}</div></div>`; }
function contact(t) {
  return `<section id="contact" class="contact"><div class="wrap"><div class="contact-grid">
    <div><h2>${esc(t.ui.contactTitle)}</h2><p class="sub" style="margin-bottom:22px">${esc(t.ui.contactBody)}</p>
      <a class="btn" href="${releases}">${esc(t.ui.contactBtn)}</a><p class="small" style="margin-top:12px">${esc(t.ui.contactMeta)}</p></div>
    <div class="team">${t.ui.links.map(([ini, name, desc, href], i) => `<a class="member" style="text-decoration:none;color:inherit" href="${href}"><span class="ava${i % 2 ? " ava2" : ""}">${ini}</span><div><b>${esc(name)}</b><span>${esc(desc)}</span></div></a>`).join("")}</div>
  </div></div></section>`;
}

async function homePage(t) {
  const prefix = t.dir ? "../" : "./";
  const sd = prefix + shotDir(t);
  const hero = t.features[0];
  const appBlocks = t.features.map((f, i) => `<div class="split${i % 2 ? " rev" : ""}" id="app-${f.id}">
    <div class="t"><span class="tag">${esc(f.audience)}</span><h3 style="font-size:26px">${esc(f.name)}</h3><p>${esc(f.detail)}</p>
      <ul class="ticks">${f.highlights.map(([n, d]) => `<li><b>${esc(n)}.</b> ${rich(d)}</li>`).join("")}</ul>
      <p><a class="btn ghost sm" href="${f.id}/">${esc(t.ui.explore)} ${esc(f.name)}</a></p></div>
    ${featureShot(t, f, prefix, i === 0)}</div>`).join("\n");
  const ids = t.ui.nav.map(([id]) => id);
  const body = `
<div class="hero"><div class="wrap">
  <h1>${esc(t.hero.h1)}<em>${esc(t.hero.em)}</em></h1><p class="lead">${esc(t.hero.lead)}</p>
  <div class="cta"><a class="btn" href="${releases}">${esc(t.ui.cta)}</a><a class="btn ghost" href="screenshots/">${esc(t.ui.viewAll)}</a></div>
  <p class="small">${esc(t.hero.note)}</p>
  <div class="strip">${t.hero.strip.map(([b, d]) => `<div><b>${esc(b)}</b>${esc(d)}</div>`).join("")}</div>
  <figure class="shot">${zoomLink(t, sd + hero.shot + ".png", hero.name, hero.alt, img(sd + hero.shot + ".png", hero.alt, true))}</figure>
</div></div>
<section id="problem" class="problem"><div class="wrap"><h2>${esc(t.problems.title)}</h2><p class="sub">${esc(t.problems.sub)}</p>
  <div class="grid">${t.problems.items.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div></div></section>
<section class="alt" id="solution"><div class="wrap"><h2>${esc(t.solution.title)}</h2><p class="sub">${esc(t.solution.sub)}</p>${steps(t.solution.steps)}</div></section>
<section id="${ids[0]}"><div class="wrap"><h2>${esc(t.appsTitle)}</h2><p class="sub">${esc(t.appsSub)}</p>${appBlocks}</div></section>
<section class="alt" id="${ids[1]}"><div class="wrap"><h2>${esc(t.audiences.title)}</h2><p class="sub">${esc(t.audiences.sub)}</p>
  ${t.audiences.items.map((a) => `<div class="card seg"><div><span class="tag">${esc(a.tag)}</span><h3>${esc(a.title)}</h3><p>${esc(a.need)}</p></div><dl><dt>Nestor</dt><dd>${rich(a.help)}</dd><dt>→</dt><dd><a href="${a.href}">${esc(a.link)}</a></dd></dl></div>`).join("\n")}</div></section>
<section id="${ids[2]}"><div class="wrap"><h2>${esc(t.deploy.title)}</h2><p class="sub">${esc(t.deploy.sub)}</p>
  <div class="grid">${t.deploy.modes.map((m) => `<div class="card"><span style="color:var(--accent)">${icon(m.icon)}</span><h3 style="margin-top:8px">${esc(m.title)}</h3><p>${esc(m.description)}</p><ul class="ticks">${m.bullets.map((b) => `<li>${rich(b)}</li>`).join("")}</ul><p style="margin-top:14px"><a href="${m.href}">${esc(m.link)}</a></p></div>`).join("")}</div></div></section>
<section class="alt" id="${ids[3]}"><div class="wrap"><h2>${esc(t.compare.title)}</h2><p class="sub">${esc(t.compare.sub)}</p>
  <div class="compare">${t.compare.items.map((c) => `<div class="card"><h3>${esc(c.name)}</h3><dl><dt>${t.lang === "vi" ? "Cách hoạt động thường gặp" : "Typical approach"}</dt><dd>${esc(c.focus)}</dd><dt>Nestor</dt><dd>${esc(c.fit)}</dd></dl></div>`).join("")}</div>
  <p style="margin-top:22px"><a class="btn ghost sm" href="compare/">${esc(t.compare.more)}</a></p></div></section>
<section id="gallery"><div class="wrap"><div class="group-head"><div><h2>${esc(t.ui.allShots)}</h2><p class="sub">${esc(t.ui.shotsIntro)}</p></div><a class="btn ghost sm" href="screenshots/">${esc(t.ui.viewAll)}</a></div>
  ${galleryGrid(t, ["02-chat", "11-documents-category", "05-kanban", "08-notebook-editor"], prefix)}</div></section>
<section class="alt" id="${ids[4]}"><div class="wrap"><h2>${esc(t.lang === "vi" ? "Câu hỏi thường gặp" : "Frequently asked questions")}</h2>
  ${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(a)}</p></details>`).join("\n")}</div></section>
${contact(t)}`;
  await writeFile(new URL(t.dir + "index.html", output), layout(t, { route: "", title: t.siteTitle, description: t.siteDescription, body, isHome: true }));
}

async function featurePages(t) {
  for (const f of t.features) {
    const prefix = "../".repeat((t.dir ? 1 : 0) + 1);
    const related = t.features.filter((o) => o.id !== f.id);
    const extra = f.extra.length ? `<section><div class="wrap"><h2>${esc(t.ui.screenshotsOf)}</h2><p class="sub"></p>${galleryGrid(t, f.extra, prefix)}</div></section>` : "";
    const body = `<div class="hero sub-hero"><div class="wrap"><span class="tag">${esc(f.audience)}</span><h1>${esc(f.name)}</h1><p class="lead">${esc(f.detail)}</p>
      <div class="cta"><a class="btn" href="${releases}">${esc(t.ui.cta)}</a><a class="btn ghost" href="${prefix}${t.dir}install/">${esc(t.ui.seeInstall)}</a></div>
      <figure class="shot">${zoomLink(t, prefix + shotDir(t) + f.shot + ".png", f.name, f.alt, img(prefix + shotDir(t) + f.shot + ".png", f.alt, true))}</figure></div></div>
    <section><div class="wrap"><h2>${esc(t.ui.keyFeatures)}</h2><div class="grid" style="margin-top:20px">${f.highlights.map(([n, d]) => `<div class="card"><h3>${esc(n)}</h3><p>${rich(d)}</p></div>`).join("\n")}</div></div></section>
    <section class="alt"><div class="wrap"><h2>${esc(f.flow[0])}</h2><p class="sub"></p>${steps(f.flow[1])}</div></section>
    ${extra}
    <section class="${extra ? "alt" : ""}"><div class="wrap"><h2>${esc(t.ui.moreFeatures)}</h2><p class="sub"></p><div class="grid">${related.map((o) => `<a class="card" style="text-decoration:none;color:inherit" href="../${o.id}/"><span style="color:var(--accent)">${icon(o.icon)}</span><h3 style="margin-top:6px">${esc(o.name)}</h3><p>${esc(o.summary)}</p></a>`).join("")}</div></div></section>
    ${contact(t)}`;
    await mkdir(new URL(t.dir + f.id + "/", output), { recursive: true });
    await writeFile(new URL(t.dir + f.id + "/index.html", output), layout(t, { route: f.id + "/", title: f.title, description: f.description, body, crumbs: [[f.name, f.id + "/"]], image: "shots/" + (t.lang === "vi" ? "vi/" : "en/") + f.shot + ".png" }));
  }
}

async function showcasePages(t) {
  const prefix = "../".repeat((t.dir ? 1 : 0) + 1);
  const pages = [
    ["screenshots", t.screenshotsTitle, t.screenshotsDescription, t.ui.screenshotsNav, `${pageHero(t.ui.screenshotsNav, t.ui.shotsIntro)}<section><div class="wrap">${galleryGrid(t, galleryFiles, prefix)}</div></section>${contact(t)}`],
    ["compare", t.compareTitle, t.compareDescription, t.compare.title, `${pageHero(t.compareDetail.title, t.compareDetail.sub)}<section><div class="wrap"><div class="grid three">${t.compareDetail.points.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${rich(p)}</p></div>`).join("")}</div></div></section><section class="alt"><div class="wrap"><h2>${esc(t.compare.title)}</h2><p class="sub">${esc(t.compare.sub)}</p><div class="compare">${t.compare.items.map((c) => `<div class="card"><h3>${esc(c.name)}</h3><dl><dt>${t.lang === "vi" ? "Cách hoạt động thường gặp" : "Typical approach"}</dt><dd>${esc(c.focus)}</dd><dt>Nestor</dt><dd>${esc(c.fit)}</dd></dl></div>`).join("")}</div></div></section>${contact(t)}`],
    ["install", t.installPage.title, t.installPage.description, t.ui.installNav, `${pageHero(t.installPage.h1, t.installPage.lead, `<div class="cta"><a class="btn" href="${releases}">${esc(t.ui.cta)}</a></div>`)}${t.installPage.sections.map(([h, p, code], i) => `<section class="${i % 2 ? "" : "alt"}"><div class="wrap"><h2>${esc(h)}</h2><p class="sub">${rich(p)}</p>${code ? `<pre><code>${esc(code)}</code></pre>` : ""}</div></section>`).join("")}${contact(t)}`],
  ];
  for (const [route, title, description, crumb, body] of pages) {
    await mkdir(new URL(t.dir + route + "/", output), { recursive: true });
    await writeFile(new URL(t.dir + route + "/index.html", output), layout(t, { route: route + "/", title, description, body, crumbs: [[crumb, route + "/"]] }));
  }
  return pages.map(([route]) => route + "/");
}

await rm(output, { recursive: true, force: true });
for (const dir of ["shots/en/", "shots/vi/", "vi/"]) await mkdir(new URL(dir, output), { recursive: true });
for (const file of galleryFiles) {
  for (const [from, to] of [["screenshots/", "shots/en/"], ["screenshots/vi/", "shots/vi/"]]) {
    await access(new URL(from + file + ".png", docs));
    await cp(new URL(from + file + ".png", docs), new URL(to + file + ".png", output));
  }
}
await cp(new URL("nestor-logo.png", docs), new URL("logo.png", output));
await cp(new URL("nestor-social-preview.png", docs), new URL("social-preview.png", output));
await cp(new URL("styles.css", root), new URL("styles.css", output));
await cp(new URL("site.js", root), new URL("site.js", output));

const routes = [];
for (const t of Object.values(locales)) {
  await homePage(t);
  await featurePages(t);
  const extra = await showcasePages(t);
  routes.push(t.dir, ...t.features.map((f) => t.dir + f.id + "/"), ...extra.map((r) => t.dir + r));
}
const today = new Date().toISOString().slice(0, 10);
await writeFile(new URL("sitemap.xml", output), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((r) => `  <url><loc>${esc(absolute(r))}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
await writeFile(new URL("robots.txt", output), `User-agent: *\nAllow: /\n\nSitemap: ${absolute("sitemap.xml")}\n`);
await writeFile(new URL(".nojekyll", output), "");
const en = locales.en;
await writeFile(new URL("404.html", output), layout(en, { route: "", title: "Page not found | Nestor Agent", description: en.siteDescription, notFound: true,
  body: `<section><div class="wrap"><h1>Page not found</h1><p><a class="btn" href="${site.pathname}">${esc(en.ui.home)}</a></p></div></section>` }));
console.log(`Built ${routes.length} pages in ${fileURLToPath(output)}`);
