"""Tests for audit_links.py. Run: python3 -m unittest scripts/test_audit_links.py (from the skill folder)."""
import http.server
import threading
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
import audit_links  # noqa: E402


class Handler(http.server.BaseHTTPRequestHandler):
    """The last part of the path decides the answer: ok, gone, redirect-keep or redirect-lose."""

    def do_GET(self):  # noqa: N802
        name = self.path.split("?")[0].rsplit("/", 1)[-1]
        if name == "gone":
            self.send_response(404)
        elif name == "redirect-keep":
            self.send_response(302)
            self.send_header("Location", "/ok?tag=me")
        elif name == "redirect-lose":
            self.send_response(302)
            self.send_header("Location", "/ok")
        else:
            self.send_response(200)
        self.end_headers()

    def log_message(self, *args):
        pass


class AuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def run_page(self, html, check=False):
        path = Path(__file__).parent / "_page.html"
        path.write_text(html, encoding="utf-8")
        try:
            return audit_links.audit(str(path), self.base + "/page", check, 100, 5)
        finally:
            path.unlink()

    def test_finds_networks_and_flags(self):
        result = self.run_page(
            '<a href="https://www.awin1.com/cread.php?x=1">A</a>'
            "<p>Affiliate links: I may earn a commission.</p>"
            '<a href="https://www.amazon.com/dp/B1" rel="sponsored">B</a>'
            '<a href="https://example.com/x">C</a>'
        )
        self.assertEqual(result["affiliate_links"], 2)
        first, second = result["links"]
        self.assertEqual(first["network"], "Awin")
        self.assertIn("no-sponsored", first["flags"])
        self.assertIn("before-disclosure", first["flags"])
        self.assertFalse(result["disclosure_before_first_link"])
        self.assertIn("no-tag", second["flags"])
        self.assertNotIn("no-sponsored", second["flags"])
        self.assertNotIn("before-disclosure", second["flags"])

    def test_accepts_a_disclosed_page(self):
        result = self.run_page(
            "<p>This page has affiliate links. I may earn a commission.</p>"
            '<a href="https://www.amazon.com/dp/B1?tag=me-20" rel="sponsored nofollow">B</a>'
        )
        self.assertEqual(result["links"][0]["flags"], [])
        self.assertTrue(result["disclosure_before_first_link"])

    def test_checks_cloaked_links_for_errors_and_lost_tags(self):
        result = self.run_page(
            '<a href="/go/ok" rel="sponsored">ok</a><a href="/go/gone" rel="sponsored">gone</a>'
            '<a href="/out/redirect-lose?tag=me" rel="sponsored">lose</a>'
            '<a href="/out/redirect-keep?tag=me" rel="sponsored">keep</a>',
            check=True,
        )
        by_path = {row["url"].split(self.base)[1]: row for row in result["links"]}
        self.assertEqual(by_path["/go/ok"]["network"], "cloaked link (own domain)")
        self.assertEqual(by_path["/go/ok"]["status"], 200)
        self.assertNotIn("broken", by_path["/go/ok"]["flags"])
        self.assertIn("broken", by_path["/go/gone"]["flags"])
        self.assertEqual(by_path["/go/gone"]["status"], 404)
        self.assertIn("redirect-lost-tag", by_path["/out/redirect-lose?tag=me"]["flags"])
        self.assertNotIn("redirect-lost-tag", by_path["/out/redirect-keep?tag=me"]["flags"])

    def test_reports_a_link_that_cannot_be_reached(self):
        status, final, error = audit_links.check_url("http://127.0.0.1:9/never", 2)
        self.assertIsNone(status)
        self.assertIsNotNone(error)
        self.assertEqual(final, "http://127.0.0.1:9/never")


if __name__ == "__main__":
    unittest.main()
