# DevOps & Automation Micro-Tools Hub

A fast, zero-dependency, browser-only directory of **24 interactive engineering micro-tools** across four high-impact infrastructure clusters: **Webhooks & n8n Reliability**, **Supabase & PostgreSQL RLS Security**, **AI Agents / MCP / RAG Economics**, and **MikroTik RouterOS & ISP NetOps**.

**Live Hub:** https://pabloian92.github.io/dev-automation-tools-hub/

## Privacy & Security Architecture

- **100% Client-Side Execution:** Every HMAC signature verifier, SHA-256 generator, SQL policy builder, RouterOS script generator, and FinOps calculator executes locally inside your browser.
- **Strict Content Security Policy:** Every page enforces:
  ```text
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;
  ```
- **Zero External Requests:** No analytics scripts, no third-party CDNs, no external fonts, and zero server uploads—webhook secrets and schemas never leave your browser.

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

## Build & Test Locally

```bash
python3 build_pseo.py
pytest -v
```

The static generator compiles `data/tools.json` + `assets/` into `docs/` (including `sitemap.xml`, `robots.txt`, `404.html`, and JSON-LD `SoftwareApplication` + `FAQPage` structured data on every tool page) ready for GitHub Pages.
