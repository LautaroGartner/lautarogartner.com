# lautarogartner.com

The personal blog, separated from the Paideia Framework repository. Paideia remains the generator; this repository owns site identity, content, assets, and publishing.

## Local development

```bash
npm install
npm run dev
```

The public site runs through Paideia. The admin UI runs through Vite and expects the API routes under `api/`; use `vercel dev` when testing authenticated saves locally.

Assessment submissions appear in the private admin under **Leads** (`/admin/?view=leads`). The form and admin read the same `LEAD_DATABASE_URL`. Qualification tags are saved in that database. For local use, point both processes at the same SQLite file outside the public directory.

## Publishing

Vercel serves the allowlisted `release/` directory produced by `npm run build`. The homepage, Writing, Projects, About, Work and Contact are available in English and under `/es`. Work and Contact post directly to `/api/enquiry`. The previous English assessment remains at `/assessment` for old campaign links. It, `/privacy` and `/thank-you` are excluded from search. `/more-clients` redirects to `/assessment`.

Publish on [Substack](https://lautarogartner.substack.com). [Sync Substack essays](https://github.com/LautaroGartner/lautarogartner.com/actions/workflows/sync-essays.yml) checks the public RSS feed every four hours. To check sooner, choose **Run workflow** on main. Only new slugs trigger a commit to main and a Vercel deployment. Both homepages show the latest three entries and both writing pages keep the full archive. Readers finish signup on Substack.

The importer uses the local publication date in Argentina, title, subtitle, first figure caption and cover. It saves 800px WebP covers to `public/essay-covers/`. The Spanish archive uses the original subtitle until you add `summaryEs` in `content/essays.json`. Existing entries and covers are preserved even after they leave the feed. Edit them directly for corrections, slug changes or translations.

If the direct RSS request fails or returns an invalid feed, the importer tries `https://www.lautarogartner.com/api/substack-feed`. This endpoint fetches only the public Substack feed, with up to five minutes of CDN caching and a 4 MiB limit. Both sources must supply a nonempty feed for this publication. If both fail, the run fails before writing to the archive. The import uses the same RSS snapshot as the check.

For a local check, run `python3 scripts/sync_essays.py --check` with Python 3.10 or newer and curl. Remove `--check` to import new essays with `cwebp` installed. Run importer tests with `python3 -B -m unittest discover -s tests -p 'test_sync_essays.py'`.

Historical posts, portfolio pages and demos stay in the intermediate `dist/` build. The editor still compiles published articles and excludes drafts. These articles do not enter the public release.

Copy `.env.example` to `.env.local` and configure the values in Vercel. Generate `SESSION_SECRET` with `openssl rand -base64 48`.

Production admin authentication uses a GitHub OAuth app with callback URL `https://www.lautarogartner.com/api/auth-callback`. Access is allowlisted to the immutable `ADMIN_GITHUB_USER_ID`; no site password is stored. The OAuth token is used only to verify identity and is then revoked best-effort.

Use a fine-grained `GITHUB_TOKEN` restricted to this repository with Contents read/write access. This separate token performs content commits and must never be exposed to the browser.

## Deploy

Create a new GitHub repository named `lautarogartner.com`, push this project, import it into Vercel, and move the existing domain to the new Vercel project after the preview deployment passes.

## Portfolio content and presentation

The public website remains static Paideia HTML. React/Vite is only the admin.

- `site/personal.mjs` and `site/personal.css` render the personal pages. Edit the consulting offer in `site/consulting.mjs`.
- `site/presentation.mjs` and `site/routes.mjs` compose the routes. The public allowlist lives in `scripts/build-public-release.mjs`.
- `content/pages/about.json` and `content/pages/about-es.json` hold the English and Spanish biographies.
- `api/preview.mjs` uses the same shared presentation for editable About/articles; authentication, CSRF and save APIs are unchanged. This route was covered by renderer tests, not a real production authenticated session. The iframe inherits the current preview host so local assets do not point to unpublished production paths.
- `public/work` contains local optimized captures and the original 1200×630 social composition. Asset provenance is in `docs/assets-manifest.json`; copy/evidence limits are in `docs/content-evidence.md`.
- The minimal vendor extension adds optional localized header/footer HTML, SEO title, social image, canonical path and alternate language links. Existing pages without these fields retain the default renderer. The site supplies its own content, styles and chrome; no framework migration.

### Check and preview

```bash
npm run check
npm run build
node --test tests/portfolio.test.mjs
npm run test:security
npm run doctor
npm run inspect
npm start
```

The built preview normally runs at http://localhost:3000. Check `/`, `/es`, `/work`, `/es/contact`, `/assessment#discuss` and `/writing`. The standalone Paideia runtime serves static pages. Test hosting redirects with a Vercel-compatible server.

Detailed results, laboratory reports, screenshots and verification limits: `docs/qa/verification.md`.
