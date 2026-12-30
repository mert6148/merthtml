from __future__ import annotations

import shutil
import statistics
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path
from typing import Sequence
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]


def median(values: Sequence[int]) -> int | float:
    if not values:
        raise ValueError("values must not be empty")
    if not all(isinstance(value, int) and not isinstance(value, bool) for value in values):
        raise TypeError("values must contain only integers")
    return statistics.median(values)


class LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[str] = []
        self.scripts: list[str] = []
        self.stylesheets: list[str] = []
        self.title_seen = False
        self.main_seen = False

    def handle_starttag(
        self,
        tag: str,
        attrs: list[tuple[str, str | None]],
    ) -> None:
        attributes = dict(attrs)
        if tag == "a" and attributes.get("href"):
            self.links.append(attributes["href"])
        if tag == "script" and attributes.get("src"):
            self.scripts.append(attributes["src"])
        if tag == "link" and attributes.get("rel") == "stylesheet" and attributes.get("href"):
            self.stylesheets.append(attributes["href"])
        if tag == "title":
            self.title_seen = True
        if tag == "main":
            self.main_seen = True


def parse_html(relative_path: str) -> LinkParser:
    parser = LinkParser()
    parser.feed((ROOT / relative_path).read_text(encoding="utf-8"))
    parser.close()
    return parser


def local_reference_is_resolvable(page: str, reference: str) -> bool:
    parsed = urlparse(reference)
    if parsed.scheme or reference.startswith(("//", "#", "mailto:", "tel:", "javascript:")):
        return True

    base = ROOT / page
    target = (base.parent / parsed.path).resolve()
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        return False
    return target.exists()


class MedianTests(unittest.TestCase):
    def test_odd_number_of_values(self) -> None:
        self.assertEqual(median([7, 1, 5, 3, 9]), 5)

    def test_even_number_of_values(self) -> None:
        self.assertEqual(median([1, 2, 3, 4]), 2.5)

    def test_empty_values_raise(self) -> None:
        with self.assertRaisesRegex(ValueError, "must not be empty"):
            median([])


class SiteStructureTests(unittest.TestCase):
    def test_main_public_pages_exist(self) -> None:
        for relative_path in (
            "index.html",
            "about.html",
            "reference.html",
            "blog.html",
            "contact.html",
            "login.html",
            "register.html",
        ):
            with self.subTest(page=relative_path):
                self.assertTrue((ROOT / relative_path).is_file())

    def test_root_and_theme_pages_have_titles_and_main_content(self) -> None:
        for relative_path in ("index.html", "themes/index.html"):
            with self.subTest(page=relative_path):
                parser = parse_html(relative_path)
                self.assertTrue(parser.title_seen)
                self.assertTrue(parser.main_seen)

    def test_local_assets_and_links_resolve(self) -> None:
        for relative_path in (
            "index.html",
            "about.html",
            "reference.html",
            "blog.html",
            "contact.html",
            "login.html",
            "register.html",
            "admin/index.html",
            "themes/index.html",
        ):
            if not (ROOT / relative_path).is_file():
                continue
            parser = parse_html(relative_path)
            references = parser.links + parser.scripts + parser.stylesheets
            for reference in references:
                with self.subTest(page=relative_path, reference=reference):
                    self.assertTrue(local_reference_is_resolvable(relative_path, reference))

    def test_root_admin_assets_exist(self) -> None:
        for relative_path in ("admin/index.html", "admin/admin.css", "admin/admin.js"):
            with self.subTest(file=relative_path):
                self.assertTrue((ROOT / relative_path).is_file())

    def test_theme_assets_exist(self) -> None:
        for relative_path in ("themes/index.html", "themes/theme.css", "themes/script.js"):
            with self.subTest(file=relative_path):
                self.assertTrue((ROOT / relative_path).is_file())


class JavaScriptSyntaxTests(unittest.TestCase):
    def test_site_and_theme_javascript_syntax(self) -> None:
        node = shutil.which("node")
        if node is None:
            self.skipTest("Node.js is not available")

        for relative_path in (
            "script.js",
            "admin/admin.js",
            "themes/script.js",
        ):
            with self.subTest(file=relative_path):
                completed = subprocess.run(
                    [node, "--check", str(ROOT / relative_path)],
                    capture_output=True,
                    text=True,
                    check=False,
                )
                self.assertEqual(completed.returncode, 0, completed.stderr)


class TestRunner:
    def __init__(self) -> None:
        self.result: unittest.TextTestResult | None = None

    def run(self) -> bool:
        suite = unittest.defaultTestLoader.loadTestsFromModule(__import__(__name__))
        self.result = unittest.TextTestRunner(verbosity=2).run(suite)
        return self.result.wasSuccessful()

    def get_result(self) -> unittest.TextTestResult | None:
        return self.result


if __name__ == "__main__":
    runner = TestRunner()
    raise SystemExit(0 if runner.run() else 1)
