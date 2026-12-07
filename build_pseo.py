#!/usr/bin/env python3
"""Programmatic SEO static site generator for DevOps & Automation Micro-Tools."""

from __future__ import annotations

import html
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "tools.json"
ASSETS_DIR = ROOT / "assets"
DOCS_DIR = ROOT / "docs"

STRICT_CSP = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; "
    "connect-src 'none'; "
    "img-src 'self' data:;"
)


def e(text: str) -> str:
    return html.escape(str(text), quote=True)


def json_ld_script(payload: dict) -> str:
    raw = json.dumps(payload, indent=2, ensure_ascii=False)
    safe = raw.replace("</", "<\\/")
    return f'<script type="application/ld+json">\n{safe}\n</script>'


def render_cta_banner(cluster: dict, heading_tag: str = "h2") -> str:
    buttons = []
    for cta in cluster["ctas"]:
        cls = "cta-btn cta-btn-primary" if cta.get("kind") == "primary" else "cta-btn"
        buttons.append(
            f'<a class="{cls}" href="{e(cta["url"])}" target="_blank" rel="noopener noreferrer">'
            f'{e(cta["label"])}</a>'
        )
    return (
        f'<aside class="cta-banner" style="--cluster-accent: {e(cluster["accent"])}" '
        f'aria-label="{e(cluster["short_label"])} Production Solutions">\n'
        f'  <div class="cta-copy-wrap">\n'
        f'    <div class="cta-kicker">{e(cluster["short_label"])} — Production Toolkit</div>\n'
        f'    <{heading_tag}>{e(cluster["cta_headline"])}</{heading_tag}>\n'
        f'    <p>{e(cluster["cta_copy"])}</p>\n'
        f'  </div>\n'
        f'  <div class="cta-actions">\n'
        f'    ' + "\n    ".join(buttons) + "\n"
        f'  </div>\n'
        f'</aside>'
    )


def render_head(
    *,
    title: str,
    description: str,
    canonical: str,
    site_name: str,
    css_href: str,
    json_ld: dict,
    keywords: list[str] | None = None,
) -> str:
    kw_tag = (
        f'\n  <meta name="keywords" content="{e(", ".join(keywords))}">'
        if keywords
        else ""
    )
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{STRICT_CSP}">
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}">{kw_tag}
  <link rel="canonical" href="{e(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{e(site_name)}">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(description)}">
  <meta property="og:url" content="{e(canonical)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="{e(title)}">
  <meta name="twitter:description" content="{e(description)}">
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23121821' stroke='%2310b981' stroke-width='2'/%3E%3Ctext x='5' y='22' font-family='monospace' font-weight='bold' font-size='16' fill='%2310b981'%3E%3E_%3C/text%3E%3C/svg%3E">
  <link rel="stylesheet" href="{e(css_href)}">
  {json_ld_script(json_ld)}
</head>"""


def render_header(site: dict, home_href: str) -> str:
    return f"""<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="{e(home_href)}">
      <span class="brand-mark" aria-hidden="true">&gt;_</span>
      <span>{e(site["short_name"])}</span>
    </a>
    <nav class="header-nav" aria-label="Primary navigation">
      <a href="{e(home_href)}">All 24 Tools</a>
      <a href="{e(home_href)}#cluster-webhooks">Webhooks</a>
      <a href="{e(home_href)}#cluster-supabase">Supabase RLS</a>
      <a href="{e(home_href)}#cluster-ai-mcp">AI &amp; MCP</a>
      <a href="{e(home_href)}#cluster-mikrotik">MikroTik</a>
      <a href="{e(site["repo_url"])}" target="_blank" rel="noopener noreferrer">GitHub</a>
      <span class="csp-pill" title="Strict CSP connect-src none — all calculations run locally in your browser">0-Network CSP</span>
    </nav>
  </div>
</header>"""


def render_footer(site: dict, home_href: str, sitemap_href: str) -> str:
    return f"""<footer class="site-footer">
  <div class="container footer-inner">
    <div>{e(site["name"])} &middot; 100% client-side execution (CSP <code>connect-src 'none'</code>). Secrets never leave your browser.</div>
    <div class="footer-links">
      <a href="{e(home_href)}">Directory Hub</a>
      <a href="{e(sitemap_href)}">Sitemap</a>
      <a href="{e(site["repo_url"])}" target="_blank" rel="noopener noreferrer">Source Repo</a>
    </div>
  </div>
</footer>"""


def render_hub_page(data: dict) -> str:
    site = data["site"]
    clusters = data["clusters"]
    tools = data["tools"]
    base_url = site["base_url"].rstrip("/")
    canonical = f"{base_url}/"
    hub_title = f"{site['name']} — 24 Free Browser-Only Dev & NetOps Tools"
    hub_desc = site["tagline"]

    item_list = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": hub_title,
        "description": hub_desc,
        "url": canonical,
        "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": len(tools),
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": idx + 1,
                    "name": t["name"],
                    "url": f"{base_url}/tools/{t['slug']}/",
                }
                for idx, t in enumerate(tools)
            ],
        },
    }

    filter_buttons = [
        '<button type="button" class="filter-btn is-active" data-cluster-filter="all" aria-pressed="true">All Clusters (24)</button>'
    ]
    for cl in clusters:
        count = sum(1 for t in tools if t["cluster"] == cl["id"])
        filter_buttons.append(
            f'<button type="button" class="filter-btn" data-cluster-filter="{e(cl["id"])}" aria-pressed="false">'
            f'{e(cl["short_label"])} ({count})</button>'
        )

    sections_html = []
    for cl in clusters:
        cl_tools = [t for t in tools if t["cluster"] == cl["id"]]
        cards_html = []
        for t in cl_tools:
            search_blob = " ".join([t["name"], t["short_desc"], t["badge"], *t["keywords"]])
            cards_html.append(
                f'<a class="tool-card" href="./tools/{e(t["slug"])}/" '
                f'data-tool-card data-cluster="{e(cl["id"])}" data-search="{e(search_blob)}" '
                f'style="--cluster-accent: {e(cl["accent"])}">\n'
                f'  <div>\n'
                f'    <div class="tool-card-top">\n'
                f'      <span class="tool-badge">{e(t["badge"])}</span>\n'
                f'    </div>\n'
                f'    <h3>{e(t["name"])}</h3>\n'
                f'    <p>{e(t["short_desc"])}</p>\n'
                f'  </div>\n'
                f'  <div class="tool-card-foot"><span>Launch Interactive Tool</span><span aria-hidden="true">-&gt;</span></div>\n'
                f'</a>'
            )

        sections_html.append(
            f'<section class="cluster-section" id="cluster-{e(cl["id"])}" data-cluster-section '
            f'style="--cluster-accent: {e(cl["accent"])}">\n'
            f'  <div class="cluster-header">\n'
            f'    <div class="cluster-title-wrap">\n'
            f'      <span class="cluster-tag">{e(cl["short_label"])}</span>\n'
            f'      <h2>{e(cl["name"])}</h2>\n'
            f'      <p>{e(cl["description"])}</p>\n'
            f'    </div>\n'
            f'  </div>\n'
            f'  <div class="tool-grid">\n'
            f'    ' + "\n    ".join(cards_html) + "\n"
            f'  </div>\n'
            f'  {render_cta_banner(cl, heading_tag="h3")}\n'
            f'</section>'
        )

    head = render_head(
        title=hub_title,
        description=hub_desc,
        canonical=canonical,
        site_name=site["name"],
        css_href="./assets/styles.css",
        json_ld=item_list,
        keywords=["developer micro tools", "webhook hmac tester", "supabase rls generator", "mcp validator", "mikrotik firewall generator"],
    )

    return f"""{head}
<body>
{render_header(site, "./")}
<main class="container">
  <section class="hero">
    <div class="hero-kicker">// Offline-First Engineering Workbench</div>
    <h1>24 Free Developer &amp; Automation Micro-Tools</h1>
    <p class="hero-sub">{e(hub_desc)}</p>
    <div class="stat-strip">
      <div class="stat-box"><div class="stat-val">24</div><div class="stat-lbl">Interactive Tools</div></div>
      <div class="stat-box"><div class="stat-val">4</div><div class="stat-lbl">Infrastructure Clusters</div></div>
      <div class="stat-box"><div class="stat-val">0 bytes</div><div class="stat-lbl">Data Sent to Servers</div></div>
      <div class="stat-box"><div class="stat-val">Web Crypto</div><div class="stat-lbl">Local SHA-256 / HMAC</div></div>
    </div>
  </section>

  <section class="controls-bar" aria-label="Search and filter tools">
    <div class="search-wrap">
      <span class="search-prefix" aria-hidden="true">/</span>
      <input id="hub-search" class="search-input" type="search" placeholder="Search tools (e.g. Stripe HMAC, org_id RLS, PyMuPDF, MikroTik port 53)..." aria-label="Search tools">
    </div>
    <div class="filter-row">
      {"".join(filter_buttons)}
      <span id="hub-results-count" class="results-meta" aria-live="polite">Showing {len(tools)} of {len(tools)} tools</span>
    </div>
  </section>

  {"".join(sections_html)}
</main>
{render_footer(site, "./", "./sitemap.xml")}
<script src="./assets/tools-runtime.js" defer></script>
</body>
</html>
"""


def render_tool_page(tool: dict, cluster: dict, tools_by_slug: dict[str, dict], clusters_by_id: dict[str, dict], site: dict) -> str:
    base_url = site["base_url"].rstrip("/")
    canonical = f"{base_url}/tools/{tool['slug']}/"

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "SoftwareApplication",
                "name": tool["name"],
                "description": tool["meta_description"],
                "applicationCategory": "DeveloperApplication",
                "operatingSystem": "Web Browser",
                "url": canonical,
                "offers": {
                    "@type": "Offer",
                    "price": "0",
                    "priceCurrency": "USD",
                },
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": faq["q"],
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": faq["a"],
                        },
                    }
                    for faq in tool["faqs"]
                ],
            },
        ],
    }

    head = render_head(
        title=tool["title"],
        description=tool["meta_description"],
        canonical=canonical,
        site_name=site["name"],
        css_href="../../assets/styles.css",
        json_ld=json_ld,
        keywords=tool["keywords"],
    )

    faq_html = "\n".join(
        f'<article class="faq-item">\n'
        f'  <h3>{e(faq["q"])}</h3>\n'
        f'  <p>{e(faq["a"])}</p>\n'
        f'</article>'
        for faq in tool["faqs"]
    )

    related_cards = []
    for rslug in tool["related_slugs"]:
        rt = tools_by_slug[rslug]
        rcl = clusters_by_id[rt["cluster"]]
        related_cards.append(
            f'<a class="tool-card" href="../{e(rt["slug"])}/" style="--cluster-accent: {e(rcl["accent"])}">\n'
            f'  <div>\n'
            f'    <div class="tool-card-top"><span class="tool-badge">{e(rt["badge"])}</span></div>\n'
            f'    <h3>{e(rt["name"])}</h3>\n'
            f'    <p>{e(rt["short_desc"])}</p>\n'
            f'  </div>\n'
            f'  <div class="tool-card-foot"><span>Open Tool</span><span aria-hidden="true">-&gt;</span></div>\n'
            f'</a>'
        )

    return f"""{head}
<body style="--cluster-accent: {e(cluster["accent"])}">
{render_header(site, "../../")}
<main class="container">
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="../../">Directory Hub</a>
    <span aria-hidden="true">/</span>
    <a href="../../#cluster-{e(cluster["id"])}">{e(cluster["short_label"])}</a>
    <span aria-hidden="true">/</span>
    <span>{e(tool["name"])}</span>
  </nav>

  <section class="tool-hero">
    <span class="cluster-tag">{e(cluster["short_label"])} &middot; {e(tool["badge"])}</span>
    <h1>{e(tool["name"])}</h1>
    <p>{e(tool["short_desc"])}</p>
  </section>

  <section class="workbench" data-tool-widget="{e(tool["slug"])}" aria-label="{e(tool["name"])} interactive tool">
    <noscript>
      <div class="status-banner status-warn">Enable JavaScript to run this interactive client-side tool. Zero network requests are made (CSP connect-src 'none').</div>
    </noscript>
  </section>

  <div class="note-box">
    <strong>Operational Note:</strong> {e(tool["usage_notes"])}
  </div>

  {render_cta_banner(cluster, heading_tag="h2")}

  <section class="faq-section" aria-labelledby="faq-heading">
    <h2 id="faq-heading" class="section-heading">Technical FAQ</h2>
    <div class="faq-list">
      {faq_html}
    </div>
  </section>

  <section class="related-section" aria-labelledby="related-heading">
    <div class="cluster-header">
      <h2 id="related-heading" class="section-heading" style="margin:0">Related Engineering Tools</h2>
      <a class="btn" href="../../">&lt;- Back to All 24 Tools</a>
    </div>
    <div class="related-grid">
      {"".join(related_cards)}
    </div>
  </section>
</main>
{render_footer(site, "../../", "../../sitemap.xml")}
<script src="../../assets/tools-runtime.js" defer></script>
</body>
</html>
"""


def render_404(site: dict) -> str:
    base_url = site["base_url"].rstrip("/")
    head = render_head(
        title=f"404 Not Found | {site['short_name']}",
        description="Requested tool page was not found. Return to the DevOps & Automation Micro-Tools directory.",
        canonical=f"{base_url}/404.html",
        site_name=site["name"],
        css_href="./assets/styles.css",
        json_ld={"@context": "https://schema.org", "@type": "WebPage", "name": "404 Not Found"},
    )
    return f"""{head}
<body>
{render_header(site, "./")}
<main class="container">
  <section class="hero" style="border-bottom:0">
    <div class="hero-kicker">// HTTP 404</div>
    <h1>Tool Path Not Found</h1>
    <p class="hero-sub">The requested route does not match any of the 24 static engineering tools in this directory.</p>
    <div class="btn-row" style="margin-top:20px">
      <a class="btn btn-primary" href="./">Return to Directory Hub (24 Tools)</a>
    </div>
  </section>
</main>
{render_footer(site, "./", "./sitemap.xml")}
</body>
</html>
"""


def render_sitemap(data: dict) -> str:
    site = data["site"]
    base_url = site["base_url"].rstrip("/")
    lastmod = site["lastmod"]
    entries = [
        f"""  <url>
    <loc>{e(base_url)}/</loc>
    <lastmod>{e(lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>"""
    ]
    for tool in data["tools"]:
        entries.append(
            f"""  <url>
    <loc>{e(base_url)}/tools/{e(tool["slug"])}/</loc>
    <lastmod>{e(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>"""
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )


def render_robots(site: dict) -> str:
    base_url = site["base_url"].rstrip("/")
    return f"User-agent: *\nAllow: /\n\nSitemap: {base_url}/sitemap.xml\n"


def validate_data(data: dict) -> None:
    clusters = {c["id"] for c in data["clusters"]}
    tools = data["tools"]
    if len(tools) != 24:
        raise ValueError(f"Expected 24 tools, found {len(tools)}")
    slugs = [t["slug"] for t in tools]
    if len(set(slugs)) != len(slugs):
        raise ValueError("Duplicate tool slugs detected")
    titles = [t["title"] for t in tools]
    if len(set(titles)) != len(titles):
        raise ValueError("Duplicate tool titles detected")
    descs = [t["meta_description"] for t in tools]
    if len(set(descs)) != len(descs):
        raise ValueError("Duplicate meta descriptions detected")
    slug_set = set(slugs)
    for t in tools:
        if t["cluster"] not in clusters:
            raise ValueError(f"Unknown cluster {t['cluster']} for {t['slug']}")
        if len(t["faqs"]) < 3:
            raise ValueError(f"Tool {t['slug']} must have at least 3 FAQs")
        if len(t["related_slugs"]) != 4:
            raise ValueError(f"Tool {t['slug']} must link to exactly 4 related tools")
        for r in t["related_slugs"]:
            if r not in slug_set or r == t["slug"]:
                raise ValueError(f"Invalid related slug '{r}' in {t['slug']}")


def build() -> int:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    validate_data(data)

    if DOCS_DIR.exists():
        shutil.rmtree(DOCS_DIR)
    (DOCS_DIR / "assets").mkdir(parents=True, exist_ok=True)
    (DOCS_DIR / "tools").mkdir(parents=True, exist_ok=True)

    shutil.copy2(ASSETS_DIR / "styles.css", DOCS_DIR / "assets" / "styles.css")
    shutil.copy2(ASSETS_DIR / "tools-runtime.js", DOCS_DIR / "assets" / "tools-runtime.js")
    (DOCS_DIR / ".nojekyll").write_text("", encoding="utf-8")

    clusters_by_id = {c["id"]: c for c in data["clusters"]}
    tools_by_slug = {t["slug"]: t for t in data["tools"]}

    (DOCS_DIR / "index.html").write_text(render_hub_page(data), encoding="utf-8")
    (DOCS_DIR / "404.html").write_text(render_404(data["site"]), encoding="utf-8")
    (DOCS_DIR / "sitemap.xml").write_text(render_sitemap(data), encoding="utf-8")
    (DOCS_DIR / "robots.txt").write_text(render_robots(data["site"]), encoding="utf-8")

    for tool in data["tools"]:
        out_dir = DOCS_DIR / "tools" / tool["slug"]
        out_dir.mkdir(parents=True, exist_ok=True)
        html_out = render_tool_page(
            tool=tool,
            cluster=clusters_by_id[tool["cluster"]],
            tools_by_slug=tools_by_slug,
            clusters_by_id=clusters_by_id,
            site=data["site"],
        )
        (out_dir / "index.html").write_text(html_out, encoding="utf-8")

    print(f"Built {len(data['tools']) + 1} pSEO pages (1 hub + {len(data['tools'])} tools) into {DOCS_DIR.name}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(build())
