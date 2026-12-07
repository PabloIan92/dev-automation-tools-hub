"""Automated tests for the DevOps & Automation Micro-Tools pSEO static build."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
DATA_PATH = ROOT / "data" / "tools.json"
RUNTIME_JS = ROOT / "assets" / "tools-runtime.js"

EXPECTED_CSP = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; "
    "connect-src 'none'; "
    "img-src 'self' data:;"
)


class SimpleHTMLValidator(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.tags: list[str] = []
        self.h1_count = 0
        self.has_lang = False
        self.has_viewport = False
        self.csp_content: str | None = None
        self.canonical: str | None = None
        self.meta_desc: str | None = None
        self.og_title: str | None = None
        self.title_chunks: list[str] = []
        self._in_title = False
        self._in_jsonld = False
        self.jsonld_blocks: list[str] = []
        self._cur_jsonld: list[str] = []
        self.widget_slugs: list[str] = []
        self.hrefs: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        self.tags.append(tag)
        if tag == "html" and attr_map.get("lang") == "en":
            self.has_lang = True
        elif tag == "h1":
            self.h1_count += 1
        elif tag == "title":
            self._in_title = True
        elif tag == "meta":
            if attr_map.get("name") == "viewport":
                self.has_viewport = True
            if attr_map.get("http-equiv", "").lower() == "content-security-policy":
                self.csp_content = attr_map.get("content")
            if attr_map.get("name") == "description":
                self.meta_desc = attr_map.get("content")
            if attr_map.get("property") == "og:title":
                self.og_title = attr_map.get("content")
        elif tag == "link" and attr_map.get("rel") == "canonical":
            self.canonical = attr_map.get("href")
        elif tag == "script" and attr_map.get("type") == "application/ld+json":
            self._in_jsonld = True
            self._cur_jsonld = []
        elif tag == "a" and attr_map.get("href"):
            self.hrefs.append(attr_map["href"] or "")

        if "data-tool-widget" in attr_map and attr_map["data-tool-widget"]:
            self.widget_slugs.append(attr_map["data-tool-widget"])

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "script" and self._in_jsonld:
            self._in_jsonld = False
            self.jsonld_blocks.append("".join(self._cur_jsonld))

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_chunks.append(data)
        if self._in_jsonld:
            self._cur_jsonld.append(data)

    @property
    def title(self) -> str:
        return "".join(self.title_chunks).strip()


def parse_html(path: Path) -> SimpleHTMLValidator:
    parser = SimpleHTMLValidator()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def test_build_script_runs_cleanly() -> None:
    proc = subprocess.run(
        [sys.executable, str(ROOT / "build_pseo.py")],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"build_pseo.py failed: {proc.stderr}"
    assert "Built 25 pSEO pages" in proc.stdout


def test_all_expected_files_and_24_tools_exist() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    tools = data["tools"]
    assert len(tools) == 24
    assert (DOCS / "index.html").is_file()
    assert (DOCS / "404.html").is_file()
    assert (DOCS / "sitemap.xml").is_file()
    assert (DOCS / "robots.txt").is_file()
    assert (DOCS / ".nojekyll").is_file()
    assert (DOCS / "assets" / "styles.css").is_file()
    assert (DOCS / "assets" / "tools-runtime.js").is_file()

    for tool in tools:
        page = DOCS / "tools" / tool["slug"] / "index.html"
        assert page.is_file(), f"Missing generated tool page: {page}"


def test_sitemap_and_robots_valid() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    base_url = data["site"]["base_url"].rstrip("/")

    tree = ET.parse(DOCS / "sitemap.xml")
    root = tree.getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [el.text for el in root.findall("sm:url/sm:loc", ns)]
    assert len(locs) == 25, f"Expected 25 URLs in sitemap, got {len(locs)}"
    assert len(set(locs)) == 25
    assert f"{base_url}/" in locs
    for tool in data["tools"]:
        assert f"{base_url}/tools/{tool['slug']}/" in locs

    robots = (DOCS / "robots.txt").read_text(encoding="utf-8")
    assert "User-agent: *" in robots
    assert f"Sitemap: {base_url}/sitemap.xml" in robots


def test_unique_seo_metadata_jsonld_csp_and_structure() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    clusters_by_id = {c["id"]: c for c in data["clusters"]}
    runtime_src = RUNTIME_JS.read_text(encoding="utf-8")

    html_files = [DOCS / "index.html"] + [
        DOCS / "tools" / t["slug"] / "index.html" for t in data["tools"]
    ]
    seen_titles: set[str] = set()
    seen_descs: set[str] = set()

    for html_path in html_files:
        parsed = parse_html(html_path)
        assert parsed.has_lang, f"Missing lang='en' in {html_path}"
        assert parsed.has_viewport, f"Missing viewport meta in {html_path}"
        assert parsed.h1_count == 1, f"Expected single <h1> in {html_path}, found {parsed.h1_count}"
        assert parsed.csp_content == EXPECTED_CSP, f"CSP mismatch in {html_path}: {parsed.csp_content}"
        assert parsed.canonical and parsed.canonical.startswith("https://"), f"Missing canonical in {html_path}"
        assert parsed.og_title, f"Missing og:title in {html_path}"
        assert parsed.title and parsed.title not in seen_titles, f"Duplicate/empty title in {html_path}"
        assert parsed.meta_desc and parsed.meta_desc not in seen_descs, f"Duplicate/empty description in {html_path}"
        seen_titles.add(parsed.title)
        seen_descs.add(parsed.meta_desc)
        assert len(parsed.jsonld_blocks) == 1, f"Expected 1 JSON-LD block in {html_path}"

    for tool in data["tools"]:
        page = DOCS / "tools" / tool["slug"] / "index.html"
        parsed = parse_html(page)
        assert parsed.widget_slugs == [tool["slug"]], f"Widget mount missing for {tool['slug']}"
        assert f'"{tool["slug"]}":' in runtime_src, f"Runtime handler missing for {tool['slug']}"

        ld = json.loads(parsed.jsonld_blocks[0])
        types = {node["@type"] for node in ld.get("@graph", [])}
        assert {"SoftwareApplication", "FAQPage"}.issubset(types), f"Missing schema types on {tool['slug']}"
        faq_node = next(n for n in ld["@graph"] if n["@type"] == "FAQPage")
        assert len(faq_node["mainEntity"]) >= 3

        # Verify contextual cluster CTAs are linked
        cluster = clusters_by_id[tool["cluster"]]
        for cta in cluster["ctas"]:
            assert cta["url"] in parsed.hrefs, f"Missing CTA {cta['url']} on {tool['slug']}"

        # Verify 4 sibling tool links resolve to existing generated tool directories
        for rslug in tool["related_slugs"]:
            assert f"../{rslug}/" in parsed.hrefs, f"Missing related link {rslug} on {tool['slug']}"


def test_runtime_js_syntax_valid_with_node() -> None:
    proc = subprocess.run(
        ["node", "--check", str(DOCS / "assets" / "tools-runtime.js")],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"JS syntax error: {proc.stderr}"


def test_opsec_zero_leaks_across_all_public_files() -> None:
    forbidden_patterns = [
        re.compile(r"/home/[a-zA-Z0-9._-]+"),
        re.compile(r"[a-zA-Z0-9._%+-]+@gmail\.com", re.IGNORECASE),
        re.compile(r"\b(?:gho_|ghp_|apify_api_|nvapi-|sk-proj-|sk-ant-)[A-Za-z0-9_-]{8,}"),
        re.compile(r"\b(?:144|146)\.\d{1,3}\.\d{1,3}\.\d{1,3}\b"),
    ]
    scan_paths = [
        p
        for p in ROOT.rglob("*")
        if p.is_file()
        and ".git" not in p.parts
        and "__pycache__" not in p.parts
        and ".pytest_cache" not in p.parts
        and p.name != "test_pseo_build.py"
    ]
    assert len(scan_paths) >= 30
    for path in scan_paths:
        content = path.read_text(encoding="utf-8", errors="ignore")
        for pat in forbidden_patterns:
            match = pat.search(content)
            assert match is None, f"OpSec leak '{match.group(0)}' detected in {path.relative_to(ROOT)}"
