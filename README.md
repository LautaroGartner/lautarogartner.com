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

Publish essays on [Substack](https://lautarogartner.substack.com). Add an entry to the top of `content/essays.json` with its number, local publication date in Argentina, title, slug, painting credit and summaries in both languages. Save the original cover as `public/essay-covers/<slug>.webp` (800px wide). The page crops it using CSS. Both homepages show the first three entries. The writing pages list all entries and link to the full Substack archive. Readers finish signup on Substack.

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
