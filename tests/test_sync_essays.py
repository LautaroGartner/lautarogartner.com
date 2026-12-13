import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import sync_essays as sync


def item(slug, hour, image=""):
    return f"""<item>
      <link>{sync.PUBLICATION}/p/{slug}</link>
      <title><![CDATA[Curiosity &amp; work]]></title>
      <description>On learning.</description>
      <pubDate>Sun, 13 Dec 2026 {hour}:30:00 GMT</pubDate>
      <content:encoded><![CDATA[<figcaption>Artist, <em>Title</em> (1533).</figcaption>]]></content:encoded>
      {image}
    </item>"""


def feed(*items):
    return '<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>' + "".join(items) + "</channel></rss>"


class EssaySync(unittest.TestCase):
    def test_import_preserves_archive_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "content").mkdir()
            (root / "public/essay-covers").mkdir(parents=True)
            path = root / "content/essays.json"
            original = [{"number": 5, "slug": "known", "summaryEs": "Texto local."},
                        {"number": 4, "slug": "outside-feed"}]
            path.write_text(json.dumps(original))
            rss = feed(item("second", "04"), item("known", "00"), item("first", "01"), item("first", "01"))
            self.assertEqual(sync.sync(rss, root, check=True), 2)
            self.assertEqual(json.loads(path.read_text()), original)
            self.assertEqual(sync.sync(rss, root), 2)
            saved = path.read_bytes()
            second, first, *older = json.loads(saved)
            self.assertEqual(older, original)
            self.assertEqual((first["number"], first["slug"], first["date"]), (6, "first", "2026-12-12"))
            self.assertEqual((second["number"], second["date"]), (7, "2026-12-13"))
            self.assertEqual(first["title"], "Curiosity & work")
            self.assertEqual(first["painting"], "Artist, Title (1533)")
            self.assertFalse(first["cover"])
            self.assertEqual(sync.sync(rss, root), 0)
            self.assertEqual(saved, path.read_bytes())

    def test_filters_untrusted_input(self):
        self.assertEqual(sync.new_essays(feed(item("../../bad", "01")), []), [])
        with self.assertRaises(ValueError):
            sync.new_essays(feed(item("bad", "01", '<enclosure url="https://example.com/image/"/>')), [])

    @patch.object(sync, "fetch", side_effect=OSError("offline"))
    def test_failed_download_leaves_archive_untouched(self, fetch):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "content").mkdir()
            covers = root / "public/essay-covers"
            covers.mkdir(parents=True)
            archive = root / "content/essays.json"
            archive.write_text("[]")
            with self.assertRaises(OSError):
                sync.sync(feed(item("new", "04", '<enclosure url="https://substackcdn.com/image/art"/>')), root)
            self.assertEqual(archive.read_text(), "[]")
            self.assertEqual(list(covers.iterdir()), [])
