# Nestor Agent site

Static bilingual site (English at `/`, Vietnamese at `/vi/`) published to GitHub Pages. Each locale has a home page, seven feature pages (chat, documents, notebook, automations, models, skills, cli), `screenshots/`, `install/` and `compare/`, plus sitemap, robots, 404 and JSON-LD.

- Copy lives in `content.mjs`; layout in `build.mjs`; styles in `styles.css`.
- Screenshots and logos are read from `docs/assets/` at build time.

```sh
node site/build.mjs
python3 -m http.server 4310 --bind 127.0.0.1 --directory site/dist
```

Set `SITE_URL` if the published address changes (default `https://tranvanhuy-hichan.github.io/ai-nestor-agent/`). `.github/workflows/pages.yml` deploys `site/dist` on pushes to `main`; set Settings > Pages > Source to GitHub Actions once.
