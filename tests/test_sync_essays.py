import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import call, patch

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


class FeedDownload(unittest.TestCase):
    @patch.object(sync, "download_feed")
    def test_healthy_feed_skips_fallback(self, download):
        download.return_value = b"direct"
        self.assertEqual(sync.fetch_feed(), b"direct")
        download.assert_called_once_with(sync.FEED_URL)

    @patch.object(sync, "download_feed")
    def test_curl_http_error_uses_site_fallback(self, download):
        download.side_effect = [subprocess.CalledProcessError(22, "curl"), b"backup"]
        self.assertEqual(sync.fetch_feed(), b"backup")
        self.assertEqual(download.call_args_list, [call(sync.FEED_URL), call(sync.FALLBACK_URL)])

    @patch.object(sync.subprocess, "run")
    def test_curl_zero_exit_with_403_and_no_file_still_falls_back(self, run):
        run.return_value = subprocess.CompletedProcess("curl", 0, stdout="403")
        with self.assertRaisesRegex(ValueError, "HTTP status 403"):
            sync.fetch_feed()
        self.assertEqual([args.args[0][-1] for args in run.call_args_list], [sync.FEED_URL, sync.FALLBACK_URL])

    @patch.object(sync.subprocess, "run")
    def test_rejects_html_empty_and_wrong_publication_even_on_http_success(self, run):
        rss = feed(item("new", "04")).replace("<channel>", f"<channel><link>{sync.PUBLICATION}</link>")
        for bad in ("<html>blocked</html>", "<invalid", rss.replace(sync.PUBLICATION, "https://example.com"),
                    rss.replace(item("new", "04"), "")):
            with self.subTest(bad=bad):
                def respond(command, **kwargs):
                    body = bad if command[-1] == sync.FEED_URL else rss
                    command[command.index("--output") + 1].write_text(body)
                    return subprocess.CompletedProcess(command, 0, stdout="200")
                run.side_effect = respond
                self.assertEqual(sync.fetch_feed(), rss.encode())

    @patch.object(sync, "download_feed")
    def test_failure_of_both_sources_propagates(self, download):
        download.side_effect = [subprocess.TimeoutExpired("curl", 80), ValueError("invalid fallback")]
        with self.assertRaisesRegex(ValueError, "invalid fallback"):
            sync.fetch_feed()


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
