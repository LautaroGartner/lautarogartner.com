"""Append new Substack essays without changing the existing editorial archive."""
import argparse
import html
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
PUBLICATION = "https://lautarogartner.substack.com"
FEED_URL = PUBLICATION + "/feed"
FALLBACK_URL = "https://www.lautarogartner.com/api/substack-feed"
LOCAL_TIME = ZoneInfo("America/Argentina/Cordoba")
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, limit):
    request = urllib.request.Request(url, headers={"User-Agent": "lautarogartner.com/1.0"})
    # Only contact the publication or its image CDN, even on a redirect.
    client = urllib.request.build_opener(NoRedirect())
    with client.open(request, timeout=30) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Substack response too large")
    return data


def download_feed(url):
    # Keep retries out of stdout so a partial response cannot contaminate the XML.
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / "feed.xml"
        result = subprocess.run([
            "curl", "--disable", "--fail", "--silent", "--show-error", "--retry", "2",
            "--max-time", "30", "--retry-max-time", "45", "--max-filesize", "16777216",
            "-A", "lautarogartner.com/1.0", "--output", path, "--write-out", "%{http_code}", url,
        ], check=True, timeout=80, stdout=subprocess.PIPE, text=True)
        # Some curl versions exit zero after a 403 with --retry and no output file.
        if result.stdout != "200":
            raise ValueError(f"Unexpected HTTP status {result.stdout}")
        data = path.read_bytes()
    channel = ET.fromstring(data).find("channel")
    if (channel is None or channel.findtext("link", "").rstrip("/") != PUBLICATION
            or channel.find("item") is None):
        raise ValueError("Expected a nonempty RSS feed from our Substack publication")
    return data


def fetch_feed():
    try:
        return download_feed(FEED_URL)
    except (subprocess.SubprocessError, ET.ParseError, ValueError) as error:
        print(f"Direct Substack feed failed ({error}). Trying the site fallback.", file=sys.stderr)
    return download_feed(FALLBACK_URL)


def plain_text(value):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", value)).split())


def new_essays(feed, existing):
    items = ET.fromstring(feed).findall("channel/item")
    if not items:
        raise ValueError("No items in Substack feed")
    known = {essay["slug"] for essay in existing}
    number = max((essay["number"] for essay in existing), default=0)
    pending = []
    for item in items:
        link = item.findtext("link", "").strip()
        match = re.fullmatch(re.escape(PUBLICATION) + r"/p/([a-z0-9]+(?:-[a-z0-9]+)*)/?", link)
        if not match or match[1] in known:
            continue
        slug = match[1]
        known.add(slug)
        title = plain_text(item.findtext("title", ""))
        if not title:
            raise ValueError(f"Missing title for {slug}")
        published = parsedate_to_datetime(item.findtext("pubDate")).astimezone(LOCAL_TIME)
        body = item.findtext(CONTENT, "")
        caption = re.search(r"<figcaption\b[^>]*>(.*?)</figcaption>", body, re.S | re.I)
        image = item.find("enclosure")
        url = image.get("url") if image is not None else None
        if url and not url.startswith("https://substackcdn.com/image/"):
            raise ValueError(f"Unexpected cover URL for {slug}")
        essay = {
            "number": None,
            "date": published.date().isoformat(),
            "title": title,
            "slug": slug,
            "painting": plain_text(caption[1]).removesuffix(".") if caption else "",
            "summary": plain_text(item.findtext("description", "")),
        }
        if not url:
            essay["cover"] = False
        pending.append((published, essay, url))

    pending.sort(key=lambda row: row[0])
    for offset, (_, essay, _) in enumerate(pending, 1):
        essay["number"] = number + offset
    return [(essay, url) for _, essay, url in reversed(pending)]


def sync(feed, root=ROOT, check=False):
    archive = root / "content/essays.json"
    existing = json.loads(archive.read_text(encoding="utf-8"))
    additions = new_essays(feed, existing)
    if check or not additions:
        return len(additions)

    covers = root / "public/essay-covers"
    # Finish all downloads and conversions before publishing any changes.
    with tempfile.TemporaryDirectory(dir=covers) as temp:
        for essay, url in additions:
            if url:
                output = Path(temp) / (essay["slug"] + ".webp")
                subprocess.run(
                    ["cwebp", "-quiet", "-resize", "800", "0", "-q", "85", "-o", output, "--", "-"],
                    input=fetch(url, 32 * 1024 * 1024), check=True, timeout=60,
                )
        for cover in Path(temp).glob("*.webp"):
            cover.replace(covers / cover.name)
    data = [essay for essay, _ in additions] + existing
    archive.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return len(additions)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--feed", type=Path, help="Use an already downloaded feed")
    source.add_argument("--save-feed", type=Path, help="Save the checked RSS snapshot for import")
    parser.add_argument("--check", action="store_true", help="Only print the number of new essays")
    args = parser.parse_args()
    feed = args.feed.read_bytes() if args.feed else fetch_feed()
    count = sync(feed, check=args.check)
    if args.save_feed:
        args.save_feed.write_bytes(feed)
    print(count)
