import type {
  SiteDefinition,
  SitePage,
  WritingPost,
} from "./site.js";
import { config } from "./config.js";
import { escapeHtml } from "./utils.js";
import { FRAMEWORK_VERSION } from "./version.js";

const AUTHOR_NAME = "Lautaro Gärtner";
const AUTHOR_USERNAME = "@lautyxgr";
const X_PROFILE_URL = "https://x.com/lautyxgr";
const SOURCE_URL = "https://github.com/LautaroGartner/paideia-framework";
const SOCIAL_IMAGE_WIDTH = 1200;
const SOCIAL_IMAGE_HEIGHT = 630;

function normalizePath(pagePath: string): string {
  if (pagePath === "/") {
    return "/";
  }

  return `/${pagePath.replace(/^\/+|\/+$/g, "")}`;
}

function sortPosts(posts: WritingPost[]): WritingPost[] {
  return [...posts].sort((left, right) =>
    right.publishedAt.localeCompare(left.publishedAt)
  );
}

function siteLanguage(site: SiteDefinition): string {
  return site.language ?? "en";
}

function canonicalUrl(
  site: SiteDefinition,
  pagePath: string
): string | null {
  if (!site.url) {
    return null;
  }

  const base = site.url.replace(/\/+$/g, "");
  const normalized = normalizePath(pagePath);

  if (normalized === "/") {
    return `${base}/`;
  }

  return `${base}${normalized}`;
}

function siteAssetUrl(
  site: SiteDefinition,
  assetPath: string
): string | null {
  if (!site.url) {
    return null;
  }

  const base = site.url.replace(/\/+$/g, "");
  const normalized = `/${assetPath.replace(/^\/+/g, "")}`;

  return `${base}${normalized}`;
}

function jsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function renderHead(options: {
  site: SiteDefinition;
  path: string;
  title: string;
  description: string;
  imagePath?: string;
  type?: "website" | "article";
  publishedAt?: string;
  topics?: string[];
  structuredData?: unknown;
  robots?: string;
  canonical?: boolean;
  canonicalPath?: string;
  alternates?: { language: string; path: string }[];
  language?: string;
}): string {
  const canonical = options.canonical === false
    ? null
    : canonicalUrl(options.site, options.canonicalPath ?? options.path);
  const author = options.site.author
    ? `\n    <meta name="author" content="${escapeHtml(options.site.author)}">`
    : "";
  const canonicalLink = canonical
    ? `\n    <link rel="canonical" href="${escapeHtml(canonical)}">`
    : "";
  const socialUrl = canonical
    ? `\n    <meta property="og:url" content="${escapeHtml(canonical)}">`
    : "";
  const imageUrl = options.imagePath
    ? siteAssetUrl(options.site, options.imagePath)
    : null;
  const socialImage = imageUrl
    ? `
    <meta property="og:image" content="${escapeHtml(imageUrl)}">
    <meta property="og:image:width" content="${SOCIAL_IMAGE_WIDTH}">
    <meta property="og:image:height" content="${SOCIAL_IMAGE_HEIGHT}">
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}">`
    : "";
  const articleMeta = options.type === "article"
    ? `${options.publishedAt
        ? `\n    <meta property="article:published_time" content="${escapeHtml(options.publishedAt)}">`
        : ""}${(options.topics ?? [])
        .map((topic) => `\n    <meta property="article:tag" content="${escapeHtml(topic)}">`)
        .join("")}`
    : "";
  const structuredData = options.structuredData
    ? `\n    <script type="application/ld+json">${jsonLd(options.structuredData)}</script>`
    : "";

  return `<meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(options.title)}</title>
    <meta name="description" content="${escapeHtml(options.description)}">
    <meta name="robots" content="${escapeHtml(options.robots ?? "index,follow")}">
    <meta property="og:site_name" content="${escapeHtml(options.site.title)}">
    <meta property="og:type" content="${options.type === "article" ? "article" : "website"}">
    <meta property="og:title" content="${escapeHtml(options.title)}">
    <meta property="og:description" content="${escapeHtml(options.description)}">${socialUrl}${socialImage}${articleMeta}
    <meta name="twitter:card" content="${imageUrl ? "summary_large_image" : "summary"}">
    <meta name="twitter:title" content="${escapeHtml(options.title)}">
    <meta name="twitter:description" content="${escapeHtml(options.description)}">
    <link rel="icon" href="/favicon.ico?v=portrait-circle-20261008" sizes="16x16 32x32 48x48">
    <link rel="icon" href="/favicon.svg?v=portrait-circle-20261008" type="image/svg+xml" sizes="any">
    <link rel="icon" href="/favicon-32.png?v=portrait-circle-20261008" type="image/png" sizes="32x32">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=portrait-circle-20261008" sizes="180x180">
    <link rel="manifest" href="/site.webmanifest?v=portrait-circle-20261008">
    <meta name="theme-color" content="#f0eee8">${author}${canonicalLink}${(options.alternates ?? []).map(a => `\n    <link rel="alternate" hreflang="${escapeHtml(a.language)}" href="${escapeHtml(canonicalUrl(options.site, a.path) ?? a.path)}">`).join("")}${structuredData}
    <script defer src="/analytics.js?v=13" data-meta-pixel-id="${/^\d{5,25}$/.test(process.env.META_PIXEL_ID ?? "") ? process.env.META_PIXEL_ID : ""}" data-measurement-id="${escapeHtml(/^G-[A-Z0-9]{6,20}$/.test(process.env.GA_MEASUREMENT_ID ?? "") ? process.env.GA_MEASUREMENT_ID! : "")}"></script>
    <script>
      (() => {
        function formatRelativeDate(publishedAt, now = new Date()) {
          const published = new Date(publishedAt + "T00:00:00Z");

          if (Number.isNaN(published.getTime())) {
            return "";
          }

          const today = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate()
          ));
          const diffDays = Math.floor(
            (today.getTime() - published.getTime()) / 86400000
          );

          if (document.documentElement.lang === "es") {
            const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
            if (diffDays < 30) return relative.format(-Math.max(0, diffDays), "day");
            if (diffDays < 365) return relative.format(-Math.floor(diffDays / 30), "month");
            return relative.format(-Math.floor(diffDays / 365), "year");
          }
          if (diffDays <= 0) return "today";
          if (diffDays === 1) return "1d ago";
          if (diffDays < 30) return diffDays + "d ago";

          const diffMonths = Math.floor(diffDays / 30);

          if (diffMonths === 1) return "1 month ago";
          if (diffMonths < 12) return diffMonths + " months ago";

          const diffYears = Math.floor(diffMonths / 12);

          if (diffYears === 1) return "1 year ago";
          return diffYears + " years ago";
        }

        function updateRelativeDates() {
          for (const label of document.querySelectorAll("[data-relative-date-label]")) {
            const relativeDate = label.querySelector("[data-relative-date]");
            const value = formatRelativeDate(label.dataset.publishedAt);

            if (!relativeDate || !value) {
              continue;
            }

            relativeDate.textContent = value;
            label.hidden = false;
          }
        }

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", updateRelativeDates, { once: true });
        } else {
          updateRelativeDates();
        }

        const localHosts = new Set(["", "localhost", "127.0.0.1", "::1"]);

        if (localHosts.has(window.location.hostname)) {
          return;
        }

        for (const src of [
          "/_vercel/insights/script.js",
          "/_vercel/speed-insights/script.js",
        ]) {
          const script = document.createElement("script");
          script.defer = true;
          script.src = src;
          document.head.append(script);
        }
      })();
    </script>`;
}

function pageOutputPath(page: SitePage): string {
  const normalized = normalizePath(page.path);

  if (normalized === "/") {
    return "index.html";
  }

  return `${normalized.slice(1)}/index.html`;
}

function postPath(post: WritingPost): string {
  return `/${post.slug}`;
}

function postOutputPath(post: WritingPost): string {
  return `${post.slug}/index.html`;
}

function formatDate(value: string, language = "en"): string {
  return new Intl.DateTimeFormat(language, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function renderPostTopics(post: WritingPost): string {
  if (!post.topics || post.topics.length === 0) {
    return "";
  }

  return `<p class="post-topics">${post.topics
    .map((topic) => escapeHtml(topic))
    .join(" / ")}</p>`;
}

function authorUrlLabel(authorUrl: string): string {
  try {
    return new URL(authorUrl).hostname;
  } catch {
    return authorUrl;
  }
}

function authorSocialLabel(site: SiteDefinition): string {
  if (!site.authorUrl) {
    return site.author ?? AUTHOR_USERNAME;
  }

  try {
    const url = new URL(site.authorUrl);
    const handle = url.pathname.split("/").filter(Boolean).at(-1);

    if (handle && ["x.com", "twitter.com", "www.x.com", "www.twitter.com"].includes(url.hostname)) {
      return `@${handle}`;
    }
  } catch {
    // Fall back to the configured author below.
  }

  return site.author ?? AUTHOR_USERNAME;
}

function renderHeader(
  site: SiteDefinition,
  currentPath: string
): string {
  const label = site.author ?? AUTHOR_NAME;
  const normalizedPath = normalizePath(currentPath);
  const brand =
    normalizedPath === "/"
      ? `<span class="brand">${escapeHtml(label)}</span>`
      : `<a class="brand" href="/">${escapeHtml(label)}</a>`;
  const pageLinks = site.pages
    .filter((page) => page.nav !== false)
    .map((page) => {
      const pagePath = normalizePath(page.path);

      if (pagePath === normalizedPath || (normalizedPath === "/web/es" && pagePath === "/web")) {
        return "";
      }

      return `
          <a href="${escapeHtml(pagePath)}">${escapeHtml(page.navLabel ?? page.title)}</a>`;
    })
    .join("");
  const authorLink = site.authorUrl
    ? `
          <a href="${escapeHtml(site.authorUrl)}" rel="me">${escapeHtml(site.followLabel ?? "Follow")}</a>`
    : "";
  const languageLink = normalizedPath === "/web"
    ? `
          <a href="/web/es" lang="es">Ver en español</a>`
    : normalizedPath === "/web/es"
      ? `
          <a href="/web" lang="en">Read in English</a>`
      : "";

  return `<header>
        ${brand}
        <nav aria-label="Site">
          ${pageLinks}${languageLink}${authorLink}
        </nav>
      </header>`;
}

function renderFooter(site: SiteDefinition, options: { generatedBy?: boolean } = {}): string {
  const generatedBy =
    options.generatedBy === false
      ? ""
      : `
        <span class="generated-by">
          Generated by Paideia Framework v${escapeHtml(FRAMEWORK_VERSION)}.
        </span>`;
  const author = site.author ?? AUTHOR_NAME;
  const authorText = site.authorUrl
    ? `${escapeHtml(author)} <a href="${escapeHtml(site.authorUrl)}" rel="me">${escapeHtml(authorSocialLabel(site))}</a>`
    : escapeHtml(author);

  return `<footer>
        <span>
          ${authorText}
        </span>
        ${generatedBy}
        <a href="${escapeHtml(site.sourceUrl ?? SOURCE_URL)}">Source</a>
      </footer>`;
}

function renderAgentFileLinks(): string {
  return `<p class="agent-files">
          <a href="/system.json">system.json</a>
          <a href="/runtime.json">runtime.json</a>
          <a href="/context.json">context.json</a>
          <a href="/llms.txt">llms.txt</a>
        </p>`;
}

function renderInline(value: string): string {
  const pattern = /(\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let rendered = "";
  let cursor = 0;

  for (const match of value.matchAll(pattern)) {
    const index = match.index ?? 0;
    rendered += escapeHtml(value.slice(cursor, index));

    if (match[2]) {
      rendered += `<strong>${renderInline(match[2])}</strong>`;
    } else {
      const href = match[4];
      const safeHref = /^(?:https?:\/\/|mailto:|\/)/.test(href) ? href : "#";
      rendered += `<a href="${escapeHtml(safeHref)}">${escapeHtml(match[3])}</a>`;
    }

    cursor = index + match[0].length;
  }

  return rendered + escapeHtml(value.slice(cursor));
}

function headingId(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}

export function renderBody(value: string, illustrations: WritingPost["illustrations"] = [], withAnchors = false): string {
  const blocks = value.trim().split(/\n{2,}/);
  const rendered = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index].trim();

    if (!block) {
      continue;
    }

    if (block.startsWith("```")) {
      const code = block
        .replace(/^```[a-z]*\n?/i, "")
        .replace(/\n?```$/, "");

      rendered.push(`<pre><code>${escapeHtml(code)}</code></pre>`);
      continue;
    }

    if (block.startsWith("## ")) {
      const heading = block.slice(3).trim();
      rendered.push(`<h2${withAnchors ? ` id="${escapeHtml(headingId(heading))}"` : ""}>${renderInline(heading)}</h2>`);
      for (const illustration of illustrations ?? []) {
        if (illustration.afterHeading !== heading || !/^\/articles\/[a-z0-9/.-]+$/.test(illustration.src)) continue;
        rendered.push(`<figure class="article-figure"><a href="${escapeHtml(illustration.src)}" aria-label="${escapeHtml(illustration.alt)}"><img src="${escapeHtml(illustration.src)}" width="${illustration.width}" height="${illustration.height}" alt="${escapeHtml(illustration.alt)}" loading="lazy" decoding="async"></a><figcaption>${escapeHtml(illustration.caption)}</figcaption></figure>`);
      }
      continue;
    }

    if (block.startsWith("### ")) {
      rendered.push(`<h3>${renderInline(block.slice(4).trim())}</h3>`);
      continue;
    }

    const tableLines = block.split("\n").map(line => line.trim());
    if (tableLines.length >= 3 && tableLines[0].startsWith("|") && /^\|?(\s*:?-{3,}:?\s*\|)+\s*$/.test(tableLines[1])) {
      const cells = (line: string) => line.replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
      const headers = cells(tableLines[0]);
      const rows = tableLines.slice(2).map(cells);
      if (rows.every(row => row.length === headers.length)) {
        rendered.push(`<div class="article-table-scroll" role="region" tabindex="0" aria-label="${escapeHtml(headers.join(" · "))}"><table><thead><tr>${headers.map(cell=>`<th scope="col">${renderInline(cell)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((cell,i)=>i===0 ? `<th scope="row">${renderInline(cell)}</th>` : `<td>${renderInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }
    }

    if (block.split("\n").every((line) => /^[*-] /.test(line.trim()))) {
      const items = block
        .split("\n")
        .map((line) => `<li>${renderInline(line.trim().slice(2))}</li>`)
        .join("");

      rendered.push(`<ul>${items}</ul>`);
      continue;
    }

    if (block.split("\n").every((line) => /^\d+\. /.test(line.trim()))) {
      const items = block.split("\n").map(line => `<li>${renderInline(line.trim().replace(/^\d+\. /, ""))}</li>`).join("");
      rendered.push(`<ol>${items}</ol>`);
      continue;
    }
    if (block.split("\n").every((line) => line.trim().startsWith(">"))) {
      const lines = block.split("\n").map(line => line.trim().replace(/^> ?/, "")).filter(Boolean);
      rendered.push(`<blockquote>${lines.map(line => `<p>${renderInline(line)}</p>`).join("")}</blockquote>`);
      continue;
    }
    const paragraph = block.replace(/\s*\n\s*/g, " ");
    const className = /^\[[^\]]+\]\([^)\s]+\)$/.test(paragraph)
      ? ` class="page-actions"`
      : "";
    rendered.push(`<p${className}>${renderInline(paragraph)}</p>`);
  }

  return rendered.join("\n        ");
}

function renderStyles(): string {
  return `:root {
        --accent: #5f6f52;
        --bg: #fbfaf7;
        --line: #e8e2d8;
        --muted: #6f6a61;
        --text: #151515;

        color-scheme: light dark;
        font-family:
          ui-sans-serif,
          system-ui,
          -apple-system,
          BlinkMacSystemFont,
          "Segoe UI",
          sans-serif;

        background: var(--bg);
        color: var(--text);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --accent: #a7b995;
          --bg: #181815;
          --line: #303026;
          --muted: #9b958a;
          --text: #eeeae2;
        }
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
      }

      .shell {
        display: flex;
        flex-direction: column;
        max-width: 42rem;
        min-height: 100vh;
        margin: 0 auto;
        padding: 1.5rem 1.5rem 4rem;
      }

      header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 20px;
        margin-bottom: 2.5rem;
        padding-bottom: 8px;
      }

      header a,
      header .brand,
      nav a {
        color: inherit;
        text-decoration: none;
      }

      header a,
      header .brand {
        font-size: 1.125rem;
        font-weight: 700;
        line-height: 1.75rem;
      }

      nav {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
      }

      nav a {
        color: var(--muted);
        display: inline-flex;
        align-items: center;
        font-size: 0.75rem;
        font-weight: 500;
        line-height: 1rem;
        padding: 0.125rem 0.375rem;
        border-radius: 0.75rem;
      }

      main {
        padding-top: 0;
      }

      a:hover {
        color: var(--accent);
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      nav a:hover {
        background: var(--line);
        color: var(--text);
        text-decoration: none;
      }

      footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        margin-top: auto;
        padding: 0.75rem 0 1.5rem;
        border-top: 1px solid var(--line);
        color: var(--muted);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1rem;
      }

      footer a {
        color: inherit;
      }

      footer a:hover {
        color: var(--accent);
      }

      .generated-by {
        color: var(--muted);
      }

      .page-title,
      .not-found-title {
        margin: 0;
        max-width: 680px;
        font-size: clamp(1.8rem, 5vw, 3rem);
        line-height: 1;
        letter-spacing: 0;
      }

      .page-body p,
      .not-found-copy {
        max-width: 620px;
        margin: 18px 0 0;
        color: var(--text);
        font-size: 1rem;
        line-height: 1.75;
      }

      .page-lede {
        max-width: 620px;
        margin: 0.8rem 0 0;
        color: var(--muted);
        font-size: 1rem;
        font-style: italic;
        line-height: 1.65;
      }

      .page-body h2 {
        max-width: 620px;
        margin: 2.25rem 0 0.75rem;
        font-size: 1.15rem;
        line-height: 1.4;
      }

      .page-body ul {
        max-width: 620px;
        margin: 0.75rem 0 1.5rem;
        padding-left: 1.25rem;
      }

      .page-body li {
        margin: 0.45rem 0;
        line-height: 1.6;
      }

      .page-body a {
        color: inherit;
        text-underline-offset: 3px;
      }

      .page-body .page-actions {
        margin-top: 1.25rem;
      }

      .page-actions a {
        display: inline-flex;
        align-items: center;
        min-height: 2rem;
        padding: 0.35rem 0.65rem;
        border: 1px solid var(--line);
        border-radius: 0.35rem;
        color: var(--text);
        font-size: 0.78rem;
        font-weight: 650;
        line-height: 1.2;
        text-decoration: none;
      }

      .page-actions a:hover {
        border-color: var(--accent);
        color: var(--accent);
        text-decoration: none;
      }


      .not-found-copy {
        line-height: 1.7;
      }

      .post-list {
        display: grid;
        gap: 20px;
        margin-top: 0;
        padding-top: 0;
      }

      .post-list > h2 {
        margin: 0;
        font-size: 1rem;
        letter-spacing: 0;
      }

      .empty-state {
        margin-top: 0;
        font-size: 1rem;
      }

      .post-item {
        display: grid;
        grid-template-columns: 112px minmax(0, 1fr);
        gap: 18px;
        align-items: start;
      }

      time {
        color: var(--muted);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.75rem;
        white-space: nowrap;
      }

      .post-kicker {
        margin: 0 0 5px;
        color: var(--accent);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.72rem;
        letter-spacing: 0.08em;
        line-height: 1.4;
        text-transform: uppercase;
      }

      .post-item h2 {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 560;
        letter-spacing: 0;
        line-height: 1.25rem;
      }

      .post-item h2 a {
        color: inherit;
        text-decoration: none;
      }

      .post-title-link {
        transition: color 0.15s ease;
      }

      .post-item:hover .post-title-link {
        color: var(--accent);
        text-decoration: none;
      }

      .post-topics {
        margin: 5px 0 0;
        color: var(--muted);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1.5;
      }

      .page-body .agent-files {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        max-width: 620px;
        margin: 2rem 0 2.25rem;
        color: #6f6a61;
        font-size: 0.9rem;
        line-height: 1.5;
      }

      .page-body .agent-files a {
        color: inherit;
      }

      .page-body .agent-files a:hover {
        color: var(--accent);
      }

      .meta {
        margin-top: 0;
        color: var(--muted);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1.5;
      }

      .meta a {
        color: inherit;
      }

      .meta a:hover {
        color: var(--accent);
      }

      .post-title {
        margin: 0 0 0.25rem;
        max-width: 100%;
        font-size: 1.5rem;
        line-height: 2rem;
        letter-spacing: 0;
      }

      .description {
        max-width: 100%;
        margin: 0.5rem 0 0;
        color: var(--muted);
        font-size: 1rem;
        font-style: italic;
        line-height: 1.65;
      }

      .post-body {
        margin-top: 0.5rem;
      }

      .post-body p {
        max-width: 100%;
        margin: 1.25rem 0;
        color: var(--text);
        font-size: 1rem;
        line-height: 1.5;
      }

      .post-body h2,
      .post-body h3 {
        max-width: 100%;
        margin: 2rem 0 1rem;
        color: var(--text);
        font-size: 1.25rem;
        line-height: 1.35;
      }

      .post-body ul {
        margin: 1rem 0 1.5rem;
        padding-left: 1.25rem;
      }

      .post-body li {
        margin: 0.45rem 0;
        line-height: 1.55;
      }

      .post-body pre {
        max-width: 100%;
        margin: 1.25rem 0;
        padding: 1rem;
        overflow-x: auto;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--line) 42%, transparent);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.86rem;
        line-height: 1.6;
      }

      @media (max-width: 640px) {
        .shell {
          padding-top: 0.75rem;
        }

        header {
          align-items: baseline;
          gap: 14px;
          margin-bottom: 1.25rem;
        }

        header .brand {
          font-size: 1rem;
          line-height: 1.5rem;
        }

        nav {
          gap: 24px;
        }

        footer {
          justify-content: space-between;
          gap: 16px;
          margin-top: auto;
          padding: 1rem 0 0;
          border-top: 1px solid var(--line);
          font-size: 0.75rem;
        }

        .generated-by {
          display: none;
        }

        .post-list {
          gap: 24px;
        }

        .post-item {
          grid-template-columns: 1fr;
          gap: 6px;
        }

        .post-item h2 {
          font-weight: 560;
          line-height: 1.42;
        }

        .post-topics {
          max-width: 28rem;
        }

        .post-kicker {
          margin-bottom: 0.75rem;
        }

        .meta {
          margin-top: 0;
          line-height: 1.6;
        }

        .post-title {
          margin-top: 0;
        }

        .description {
          margin-top: 0.5rem;
          font-size: 1rem;
          line-height: 1.6;
        }

        .post-body {
          margin-top: 0.5rem;
        }

        .post-body p {
          line-height: 1.5;
        }
      }`;
}

function renderLayout(options: {
  site: SiteDefinition;
  path: string;
  title: string;
  description: string;
  body: string;
  imagePath?: string;
  shell?: "default" | "wide" | "full";
  type?: "website" | "article";
  publishedAt?: string;
  topics?: string[];
  structuredData?: unknown;
  robots?: string;
  canonical?: boolean;
  canonicalPath?: string;
  alternates?: { language: string; path: string }[];
  headerHtml?: string;
  footerHtml?: string;
  language?: string;
}): string {
  const shellClass = options.shell === "full"
    ? "shell shell-full"
    : options.shell === "wide"
      ? "shell shell-wide"
      : "shell";
  const customStyles = options.site.styles
    ? `\n      ${options.site.styles}`
    : "";

  return `<!doctype html>
<html lang="${escapeHtml(options.language ?? siteLanguage(options.site))}">
  <head>
    ${renderHead({
      site: options.site,
      path: options.path,
      title: options.title,
      description: options.description,
      imagePath: options.imagePath,
      type: options.type,
      publishedAt: options.publishedAt,
      topics: options.topics,
      structuredData: options.structuredData,
      robots: options.robots,
      canonical: options.canonical,
      canonicalPath: options.canonicalPath,
      alternates: options.alternates,
    })}
    <style>
      ${renderStyles()}${customStyles}
    </style>
  </head>
  <body>
    <div class="${shellClass}">
      ${options.headerHtml ?? options.site.headerHtml ?? renderHeader(options.site, options.path)}
      <main id="content" tabindex="-1">
${options.body}
      </main>
      ${options.footerHtml ?? options.site.footerHtml ?? renderFooter(options.site)}
    </div>
  </body>
</html>
`;
}

function renderPostList(posts: WritingPost[], options: {
  heading?: string;
  limit?: number;
} = {}): string {
  const orderedPosts = sortPosts(posts);

  if (orderedPosts.length === 0) {
    return `
        <section class="post-list" aria-label="Writing">
          <p class="empty-state">No writing published yet.</p>
        </section>`;
  }

  const visiblePosts =
    typeof options.limit === "number"
      ? orderedPosts.slice(0, options.limit)
      : orderedPosts;
  const heading = options.heading
    ? `<h2>${escapeHtml(options.heading)}</h2>`
    : "";

  return `
        <section class="post-list" aria-label="Writing">
          ${heading}
          ${visiblePosts
            .map(
              (post) => `<article class="post-item">
            <time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(formatDate(post.publishedAt, post.language))}</time>
            <div>
              <h2><a class="post-title-link" href="${escapeHtml(postPath(post))}">${escapeHtml(post.title)}</a></h2>
              ${renderPostTopics(post)}
            </div>
          </article>`
            )
            .join("\n          ")}
        </section>`;
}

export function generateFaviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#050505"/>
  <text x="32" y="40" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="700" fill="#ffffff">LG</text>
</svg>
`;
}

export function getSiteOutputPath(page: SitePage): string {
  return pageOutputPath(page);
}

export function getPostOutputPath(post: WritingPost): string {
  return postOutputPath(post);
}

export function generateSitePage(
  site: SiteDefinition,
  page: SitePage
): string {
  const title = page.seoTitle ?? (
    page.path === "/"
      ? site.title
      : `${page.title} - ${site.author ?? AUTHOR_NAME}`);

  const description =
    page.description ?? site.description;
  const isHome = normalizePath(page.path) === "/";
  const isAbout = normalizePath(page.path) === "/about";
  const isServices = ["/web", "/web/es"].includes(normalizePath(page.path));
  const pageBody = page.html
    ? page.html
    : isHome
    ? ""
    : `        <h1 class="page-title">${escapeHtml(page.title)}</h1>
        ${isServices && page.description ? `<p class="page-lede">${escapeHtml(page.description)}</p>` : ""}
        <div class="page-body">
          ${renderBody(page.body)}
          ${isAbout ? renderAgentFileLinks() : ""}
        </div>`;
  const postList =
    normalizePath(page.path) === "/" && !page.html
      ? renderPostList(site.posts)
      : "";
  const canonical = canonicalUrl(site, page.canonicalPath ?? page.path);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": isAbout ? "AboutPage" : "WebSite",
    name: title,
    description,
    url: canonical ?? undefined,
    inLanguage: page.language ?? siteLanguage(site),
    author: site.author
      ? {
          "@type": "Person",
          name: site.author,
          url: site.authorUrl ?? site.url ?? undefined,
        }
      : undefined,
  };

  return renderLayout({
    site: page.styles === undefined ? site : { ...site, styles: page.styles },
    path: page.path,
    title,
    description,
    body: `${pageBody}
${postList}`,
    shell: page.shell,
    canonicalPath: page.canonicalPath,
    headerHtml: page.headerHtml,
    robots: page.robots,
    footerHtml: page.footerHtml,
    imagePath: page.imagePath,
    alternates: page.alternates,
    language: page.language,
    structuredData: page.structuredData ?? structuredData,
  });
}

export function generatePostPage(
  site: SiteDefinition,
  post: WritingPost,
  options: {
    imagePath?: string;
  } = {}
): string {
  const canonical = canonicalUrl(site, postPath(post));

  return renderLayout({
    site,
    path: postPath(post),
    language: post.language,
    alternates: post.alternates,
    headerHtml: post.headerHtml,
    footerHtml: post.footerHtml,
    title: `${post.title} - ${site.author ?? AUTHOR_NAME}`,
    description: post.description,
    imagePath: options.imagePath,
    type: "article",
    publishedAt: post.publishedAt,
    topics: post.topics,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      inLanguage: post.language ?? siteLanguage(site),
      headline: post.title,
      description: post.description,
      datePublished: post.publishedAt,
      ...(options.imagePath ? { image: siteAssetUrl(site, options.imagePath) } : {}),
      url: canonical ?? undefined,
      mainEntityOfPage: canonical ?? undefined,
      keywords: post.topics ?? [],
      ...(post.applicationUrl ? { about: { "@type": "WebApplication", "@id": post.applicationUrl + "/#calculator", name: "The Real Cost of Your Car", url: post.applicationUrl } } : {}),
      author: {
        "@type": "Person",
        name: site.author ?? AUTHOR_NAME,
        url: post.authorUrl ?? site.authorUrl ?? site.url ?? undefined,
      },
      publisher: {
        "@type": "Person",
        name: site.author ?? AUTHOR_NAME,
      },
    },
    body: `        <h1 id="article-top" class="post-title">${escapeHtml(post.title)}</h1>
        <div class="meta"><a href="${escapeHtml(post.authorUrl ?? site.authorUrl ?? X_PROFILE_URL)}" rel="me">${escapeHtml(post.authorUrl ? (site.author ?? AUTHOR_NAME) : authorSocialLabel(site))}</a> | <time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(formatDate(post.publishedAt, post.language))}</time><span data-relative-date-label data-published-at="${escapeHtml(post.publishedAt)}" hidden> | <span data-relative-date></span></span></div>
        <p class="description">${escapeHtml(post.description)}</p>
        <div class="post-body">
          ${post.tableOfContents ? `<nav class="article-toc" aria-label="${post.language === "es" ? "En esta guía" : "In this guide"}"><p><strong>${post.language === "es" ? "En esta guía" : "In this guide"}</strong></p><ul>${post.body.split(/\n{2,}/).filter(block=>block.startsWith("## ")).map(block=>{const heading=block.slice(3).trim();return `<li><a href="#${escapeHtml(headingId(heading))}">${escapeHtml(heading)}</a></li>`;}).join("")}</ul></nav>` : ""}
          ${renderBody(post.body, post.illustrations, post.tableOfContents)}
        </div>
        <nav class="article-navigation" aria-label="${post.language === "es" ? "Navegación del artículo" : "Article navigation"}">
          <a href="${post.language === "es" ? "/es/writing" : "/writing"}">← ${post.language === "es" ? "Volver a artículos" : "Back to articles"}</a>
          <a href="#article-top">${post.language === "es" ? "Volver arriba" : "Back to top"} ↑</a>
        </nav>`,
  });
}

export function generateNotFoundPage(site: SiteDefinition): string {
  return renderLayout({
    site,
    path: "/404",
    title: `Page not found - ${site.title}`,
    description: "The requested page could not be found.",
    robots: "noindex,follow",
    canonical: false,
    body: `        <h1 class="not-found-title">Page not found</h1>
        <p class="not-found-copy">The page you are looking for does not exist yet.</p>`,
  });
}

export function generateSiteManifest(site: SiteDefinition): string {
  return generateSiteManifestWithCapabilities(site, []);
}

export function generateSiteManifestWithCapabilities(
  site: SiteDefinition,
  capabilities: string[]
): string {
  const orderedPosts = sortPosts(site.posts);

  const manifest = {
    framework: {
      name: "Paideia Framework",
      version: FRAMEWORK_VERSION,
      mode: config.mode,
    },
    capabilities,
    site: {
      title: site.title,
      description: site.description,
      url: site.url ?? null,
      author: site.author ?? null,
      language: siteLanguage(site),
      pages: site.pages.map((page) => ({
        path: normalizePath(page.path),
        canonical: canonicalUrl(site, page.canonicalPath ?? page.path),
        title: page.title,
        description: page.description ?? null,
        nav: page.nav !== false,
        tokenSummary: page.tokenSummary ?? null,
        output: pageOutputPath(page),
      })),
      posts: orderedPosts.map((post) => ({
        slug: post.slug,
        path: postPath(post),
        canonical: canonicalUrl(site, postPath(post)),
        title: post.title,
        topics: post.topics ?? [],
        description: post.description,
        publishedAt: post.publishedAt,
        tokenSummary: post.tokenSummary,
        output: postOutputPath(post),
      })),
    },
    runtime: {
      target: "static-site",
      generation: {
        strategy: "static",
        output: "dist",
      },
      generatedArtifacts: [
        "404.html",
        "favicon.svg",
        "pages",
        "posts",
        "robots.txt",
        "sitemap.xml",
        "system.json",
        "runtime.json",
        "llms.txt",
        "context.json",
      ],
    },
    trust: {
      siteContractExplicit: true,
      generatedArtifactsInspectable: true,
      tokenFriendlyContextAvailable: true,
    },
  };

  return JSON.stringify(manifest, null, 2);
}

export function generateRuntimeIdentity(
  site: SiteDefinition,
  options: {
    artifactCount: number;
    artifacts: Array<{
      path: string;
      kind: string;
      bytes: number;
    }>;
    buildId: string;
    capabilities: string[];
    generatedAt: string;
    mode: "development" | "production";
  }
): string {
  const identity = {
    framework: {
      name: "Paideia Framework",
      version: FRAMEWORK_VERSION,
    },
    build: {
      id: options.buildId,
      generatedAt: options.generatedAt,
      mode: options.mode,
      artifactCount: options.artifactCount,
    },
    capabilities: options.capabilities,
    artifacts: options.artifacts,
    site: {
      pages: site.pages.length,
      posts: site.posts.length,
    },
    runtime: {
      inspectable: true,
      normalizedManifest: true,
      agentReadable: true,
    },
  };

  return JSON.stringify(identity, null, 2);
}

function isPublicCanonicalPage(page: SitePage): boolean {
  const directives = (page.robots ?? "").toLowerCase().split(/[\s,]+/);
  return (!page.canonicalPath || page.canonicalPath === page.path)
    && !directives.includes("noindex") && !directives.includes("none");
}

export function generateLlmsText(site: SiteDefinition): string {
  const orderedPosts = sortPosts(site.posts);
  const pages = site.pages.filter(isPublicCanonicalPage)
    .map((page) => {
      const summary = page.tokenSummary
        ? ` - ${page.tokenSummary}`
        : "";
      return `- [${page.title}](${canonicalUrl(site, page.path) ?? normalizePath(page.path)})${summary}`;
    })
    .join("\n");
  const posts = orderedPosts
    .map(
      (post) =>
        `- ${post.title}: ${postPath(post)} - ${post.tokenSummary}`
    )
    .join("\n");

  return `# ${site.title}

> ${site.description}

## Pages

${pages}

## Site resources
- /system.json - runtime and site contract
- /runtime.json - runtime identity and build metadata
- /context.json - compressed site map and summaries
- /llms.txt - agent guidance

${site.url ? `\nCanonical site URL: ${site.url}` : ""}
${site.author ? `\nAuthor: ${site.author}` : ""}
Language: ${siteLanguage(site)}

## Writing

${posts}

## Generated By

Paideia Framework v${FRAMEWORK_VERSION}
`;
}

export function generateContextJson(site: SiteDefinition): string {
  const orderedPosts = sortPosts(site.posts);
  const latestPost = orderedPosts[0] ?? null;

  const context = {
    site: {
      title: site.title,
      description: site.description,
      url: site.url ?? null,
      author: site.author ?? null,
      language: siteLanguage(site),
    },
    pages: site.pages.map((page) => ({
      path: normalizePath(page.path),
      canonical: canonicalUrl(site, page.canonicalPath ?? page.path),
      title: page.title,
      description:
        page.description ?? site.description,
      tokenSummary:
        page.tokenSummary ?? page.body,
    })),
    posts: orderedPosts.map((post) => ({
      slug: post.slug,
      path: postPath(post),
      canonical: canonicalUrl(site, postPath(post)),
      title: post.title,
      topics: post.topics ?? [],
      publishedAt: post.publishedAt,
      tokenSummary: post.tokenSummary,
    })),
    writing: {
      postCount: orderedPosts.length,
      latestPost: latestPost?.slug ?? null,
    },
    generatedBy: {
      name: "Paideia Framework",
      version: FRAMEWORK_VERSION,
    },
  };

  return JSON.stringify(context, null, 2);
}

export function generateRobotsTxt(site: SiteDefinition): string {
  const sitemapUrl = site.url
    ? `${site.url.replace(/\/+$/g, "")}/sitemap.xml`
    : null;

  let content = `User-agent: *
Allow: /`;

  if (sitemapUrl) {
    content += `\n\nSitemap: ${sitemapUrl}`;
  }

  return content;
}

export function generateSitemapXml(site: SiteDefinition): string {
  if (!site.url) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
  }

  const baseUrl = site.url.replace(/\/+$/g, "");
  const orderedPosts = sortPosts(site.posts);
  const urls: string[] = [];

  for (const page of site.pages.filter(isPublicCanonicalPage)) {
    const canonical = canonicalUrl(site, page.canonicalPath ?? page.path);
    if (canonical) {
      urls.push(`  <url>
    <loc>${escapeHtml(canonical)}</loc>
  </url>`);
    }
  }

  for (const post of orderedPosts) {
    const canonical = canonicalUrl(site, postPath(post));
    if (canonical) {
      urls.push(`  <url>
    <loc>${escapeHtml(canonical)}</loc>
    <lastmod>${escapeHtml(post.publishedAt)}</lastmod>
  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}
