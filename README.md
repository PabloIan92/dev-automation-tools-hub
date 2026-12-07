# DevOps & Automation Micro-Tools Hub: 24 Free Client-Side Engineering Utilities

Stop pasting production webhook secrets, Supabase schemas, or MikroTik router configs into ad-heavy online utilities. This open-source, zero-dependency hub gives developers, DevOps engineers, and automation agencies **24 interactive browser tools** across four operational clusters: **Webhooks & n8n Reliability**, **Supabase & PostgreSQL RLS Security**, **AI Agents / MCP / RAG Economics**, and **MikroTik RouterOS & ISP NetOps**.

- **Try Now (Live 24-Tool Hub, Free):** [https://pabloian92.github.io/dev-automation-tools-hub/](https://pabloian92.github.io/dev-automation-tools-hub/)
- **Source Code (MIT License):** [https://github.com/PabloIan92/dev-automation-tools-hub](https://github.com/PabloIan92/dev-automation-tools-hub)
- **Automated Verification:** 6 tests passing in `0.28s` (`pytest`), 24 tool pages + `sitemap.xml` + JSON-LD structured data

## Quickstart: Run or Rebuild Locally in 15 Seconds

Clone and compile the entire 24-tool static site locally with Python 3.10+ (zero external runtime dependencies):

```bash
git clone https://github.com/PabloIan92/dev-automation-tools-hub.git
cd dev-automation-tools-hub
python3 build_pseo.py
pytest -v
```

Sample verified test output:

```text
$ pytest -q
......                                                                   [100%]
6 passed in 0.28s
```

Every compiled page generates valid JSON-LD metadata and deterministic client-side output, for example when validating an MCP `server.json` manifest or generating an HMAC-SHA256 webhook signature locally:

```json
{
  "status": "valid",
  "cluster": "webhooks-n8n",
  "checks_passed": 6,
  "network_requests": 0
}
```

## Privacy & Zero-Credentials Architecture

- **Local-First, Read-Only Execution:** Every HMAC verifier, SHA-256 generator, SQL RLS policy builder, RouterOS script generator, and FinOps calculator executes 100% locally in your browser.
- **Strict Content Security Policy (Sandboxed):** Every generated HTML file enforces:
  ```text
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;
  ```
- **No Data Stored & Zero Telemetry:** No analytics tags, no third-party CDNs, no external fonts, and zero server uploads. Your secrets, SQL schemas, and ACLs never leave your machine.

## Tool Directory (24 Interactive Tools)

### 1. Webhooks & n8n Reliability (6 Tools)
- [Stripe Webhook HMAC Tester](https://pabloian92.github.io/dev-automation-tools-hub/tools/stripe-webhook-hmac-tester/)
- [Shopify Webhook HMAC Verifier](https://pabloian92.github.io/dev-automation-tools-hub/tools/shopify-webhook-hmac-verifier/)
- [GitHub Webhook Signature Checker](https://pabloian92.github.io/dev-automation-tools-hub/tools/github-webhook-signature-checker/)
- [n8n Exponential Backoff Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/n8n-exponential-backoff-calculator/)
- [Webhook DLQ Sizing & Revenue Risk Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/webhook-dlq-sizing-calculator/)
- [Idempotency Key SHA-256 Generator](https://pabloian92.github.io/dev-automation-tools-hub/tools/idempotency-key-sha256-generator/)

### 2. Supabase & PostgreSQL RLS Security (6 Tools)
- [Supabase Multi-Tenant Org RLS Generator](https://pabloian92.github.io/dev-automation-tools-hub/tools/supabase-multitenant-org-rls-generator/)
- [Supabase User-Owned RLS Builder](https://pabloian92.github.io/dev-automation-tools-hub/tools/supabase-user-owned-rls-builder/)
- [Supabase Storage Bucket RLS Generator](https://pabloian92.github.io/dev-automation-tools-hub/tools/supabase-storage-bucket-rls-generator/)
- [Supabase JWT Claim RLS Builder](https://pabloian92.github.io/dev-automation-tools-hub/tools/supabase-jwt-claim-rls-builder/)
- [PostgreSQL RLS Bypass & Hardening Checklist](https://pabloian92.github.io/dev-automation-tools-hub/tools/postgres-rls-bypass-checklist/)
- [Supabase Anon Exposure & Blast-Radius Estimator](https://pabloian92.github.io/dev-automation-tools-hub/tools/supabase-anon-exposure-estimator/)

### 3. AI Agents, MCP & RAG Cost/Config (6 Tools)
- [MCP server.json Manifest Validator](https://pabloian92.github.io/dev-automation-tools-hub/tools/mcp-server-json-manifest-validator/)
- [RAG Chunk & Token Cost Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/rag-chunk-token-cost-calculator/)
- [PDF Table Batch Cost Estimator](https://pabloian92.github.io/dev-automation-tools-hub/tools/pdf-table-batch-cost-estimator/)
- [RSS-to-RAG Freshness & Dedupe Planner](https://pabloian92.github.io/dev-automation-tools-hub/tools/rss-rag-freshness-planner/)
- [Apify Pay-Per-Event Margin Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/apify-ppe-margin-calculator/)
- [AI Agent Unit Economics Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/ai-agent-unit-economics-calculator/)

### 4. MikroTik RouterOS & ISP NetOps (6 Tools)
- [MikroTik WAN Firewall Baseline Generator](https://pabloian92.github.io/dev-automation-tools-hub/tools/mikrotik-wan-firewall-generator/)
- [MikroTik DNS Amplification Blocker](https://pabloian92.github.io/dev-automation-tools-hub/tools/mikrotik-dns-amplification-blocker/)
- [MikroTik Winbox & SSH Management ACL Generator](https://pabloian92.github.io/dev-automation-tools-hub/tools/mikrotik-winbox-ssh-acl-generator/)
- [MikroTik SNMP Hardening Script Builder](https://pabloian92.github.io/dev-automation-tools-hub/tools/mikrotik-snmp-hardening-builder/)
- [MikroTik Safe-Mode Patch Pre-Flight Checklist](https://pabloian92.github.io/dev-automation-tools-hub/tools/mikrotik-safe-mode-patch-checklist/)
- [ISP Downtime & SLA Cost Calculator](https://pabloian92.github.io/dev-automation-tools-hub/tools/isp-downtime-sla-cost-calculator/)

## Pricing & Optional Production Upgrades

All 24 micro-tools in this hub are **100% free and open-source (MIT License)** with zero sign-up required. When your team needs automated CI gates, server-side replay queues, or scheduled cloud extraction, optional production kits and Pay-Per-Event cloud actors are available:

| Cluster | Free Hub Tooling | Production Kit / Cloud Actor |
| :--- | :--- | :--- |
| **Webhooks & n8n** | 6 free browser calculators & HMAC verifiers | [Webhook DLQ Shield ($99 one-time)](https://pablian.gumroad.com/l/dtczmd) · [n8n 12-Workflow Pack ($39)](https://pablian.gumroad.com/l/zvzqmv) |
| **Supabase RLS** | 6 free SQL policy generators & checklists | [Supabase RLS Auditor Pro ($49 one-time)](https://pablian.gumroad.com/l/scdaox) · [Apify MCP ($0.05/audit)](https://apify.com/pabloian92/mcp-supabase-rls-auditor) |
| **MCP & AI/RAG** | 6 free validators & unit-economics calculators | [MCP Server Launch Kit ($29 one-time)](https://pablian.gumroad.com/l/voenjr) · [PDF Table Extractor ($0.01/PDF)](https://apify.com/pabloian92/pdf-table-extractor) |
| **MikroTik & NetOps** | 6 free RouterOS script builders & SLA calculators | [NetOps & MCP Audit API Pro ($19/mo)](https://pablian.gumroad.com/l/loollg) · [Apify MCP ($0.05/audit)](https://apify.com/pabloian92/mcp-isp-network-auditor) |

## Frequently Asked Questions (FAQ)

### Is it safe to paste my Stripe/Shopify webhook secret or SQL schema into these tools?
Yes. Every page ships with `connect-src 'none'` in its Content Security Policy, which physically prevents the browser from making `fetch`, `XHR`, or `WebSocket` calls. You can verify this in DevTools Network tab (0 outbound requests).

### Can I self-host or add internal company tools to this hub?
Yes. The repository is MIT licensed. Edit `data/tools.json`, run `python3 build_pseo.py`, verify with `pytest -v`, and deploy the generated `docs/` directory to GitHub Pages, Cloudflare Pages, or an internal static server.

### How is the static build verified?
`pytest -v` validates HTML integrity, CSP headers (`connect-src 'none'`), JSON-LD `SoftwareApplication` and `FAQPage` schemas, internal links, and `sitemap.xml` coverage across all 24 tool pages.

## License

MIT License. See [LICENSE](./LICENSE) if present or the repository root terms.
