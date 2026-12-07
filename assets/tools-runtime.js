/* DevOps & Automation Micro-Tools — Client-Side Runtime (Zero Network / CSP Strict) */
(function () {
  "use strict";

  const enc = new TextEncoder();

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeIdent(val, fallback) {
    const cleaned = String(val || "").trim().replace(/[^a-zA-Z0-9_]/g, "");
    return cleaned || fallback;
  }

  function safeBucket(val, fallback) {
    const cleaned = String(val || "").trim().replace(/[^a-zA-Z0-9._-]/g, "");
    return cleaned || fallback;
  }

  function safeRouterList(val, fallback) {
    const cleaned = String(val || "").trim().replace(/[^a-zA-Z0-9._-]/g, "");
    return cleaned || fallback;
  }

  function fmtUSD(n) {
    if (!Number.isFinite(n)) return "$0.00";
    if (Math.abs(n) >= 1000) {
      return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtNum(n, dec) {
    if (!Number.isFinite(n)) return "0";
    const d = typeof dec === "number" ? dec : 0;
    return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtDuration(sec) {
    if (sec < 60) return `${sec.toFixed(1)}s`;
    if (sec < 3600) return `${(sec / 60).toFixed(1)}m`;
    if (sec < 86400) return `${(sec / 3600).toFixed(2)}h`;
    return `${(sec / 86400).toFixed(2)}d`;
  }

  function timingSafeEqualStr(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  async function hmacSha256Bytes(secret, message) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Web Crypto API requires HTTPS or localhost.");
    }
    const key = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await window.crypto.subtle.sign("HMAC", key, enc.encode(message));
    return new Uint8Array(sig);
  }

  function bytesToHex(bytes) {
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function bytesToBase64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Web Crypto API requires HTTPS or localhost.");
    }
    const digest = await window.crypto.subtle.digest("SHA-256", enc.encode(text));
    return bytesToHex(new Uint8Array(digest));
  }

  function canonicalizeJson(value, ignoredSet) {
    if (Array.isArray(value)) {
      return value.map((item) => canonicalizeJson(item, ignoredSet));
    }
    if (value && typeof value === "object") {
      const out = {};
      Object.keys(value)
        .sort()
        .forEach((k) => {
          if (!ignoredSet.has(k)) {
            out[k] = canonicalizeJson(value[k], ignoredSet);
          }
        });
      return out;
    }
    return value;
  }

  function attachCopyHandler(btn, getText) {
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const text = typeof getText === "function" ? getText() : "";
      if (!text) return;
      const orig = btn.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        btn.textContent = "Copied!";
      } catch (_) {
        btn.textContent = "Copy failed";
      }
      setTimeout(() => {
        btn.textContent = orig;
      }, 1500);
    });
  }

  /* Hub Directory Search & Cluster Filter */
  function initHubDirectory() {
    const searchInput = document.getElementById("hub-search");
    const filterBtns = Array.from(document.querySelectorAll("[data-cluster-filter]"));
    const cards = Array.from(document.querySelectorAll("[data-tool-card]"));
    const sections = Array.from(document.querySelectorAll("[data-cluster-section]"));
    const countEl = document.getElementById("hub-results-count");
    if (!searchInput || cards.length === 0) return;

    let activeCluster = "all";

    function applyFilter() {
      const q = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const cluster = card.getAttribute("data-cluster") || "";
        const haystack = (card.getAttribute("data-search") || "").toLowerCase();
        const clusterOk = activeCluster === "all" || cluster === activeCluster;
        const queryOk = !q || haystack.includes(q);
        const show = clusterOk && queryOk;
        card.classList.toggle("hidden", !show);
        if (show) visibleCount += 1;
      });

      sections.forEach((sec) => {
        const visibleInSec = sec.querySelectorAll("[data-tool-card]:not(.hidden)").length;
        sec.classList.toggle("hidden", visibleInSec === 0);
      });

      if (countEl) {
        countEl.textContent = `Showing ${visibleCount} of ${cards.length} tools`;
      }
    }

    searchInput.addEventListener("input", applyFilter);
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCluster = btn.getAttribute("data-cluster-filter") || "all";
        filterBtns.forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("is-active", isAct);
          b.setAttribute("aria-pressed", isAct ? "true" : "false");
        });
        applyFilter();
      });
    });

    applyFilter();
  }

  /* =========================================================================
     24 INTERACTIVE CLIENT-SIDE TOOL IMPLEMENTATIONS
     ========================================================================= */
  const TOOLS = {
    /* 1. Stripe Webhook HMAC Tester */
    "stripe-webhook-hmac-tester": function (root) {
      const samplePayload = JSON.stringify(
        { id: "evt_1QX9k2Sample01", type: "invoice.payment_succeeded", data: { object: { amount_paid: 9900, currency: "usd" } } },
        null,
        2
      );
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Inputs</span></h2>
            <div class="field">
              <label for="st-secret">Signing Secret (whsec_...)</label>
              <input id="st-secret" class="input" type="text" value="whsec_demo_stripe_signing_secret_9a8b7c" />
            </div>
            <div class="field">
              <label for="st-header">Stripe-Signature Header</label>
              <input id="st-header" class="input" type="text" placeholder="t=1733530000,v1=..." />
            </div>
            <div class="field">
              <label for="st-tol">Timestamp Tolerance (seconds)</label>
              <input id="st-tol" class="input" type="number" min="0" value="300" />
            </div>
            <div class="field">
              <label for="st-body">Raw Request Payload (exact bytes)</label>
              <textarea id="st-body" class="textarea">${escHtml(samplePayload)}</textarea>
            </div>
            <div class="btn-row">
              <button type="button" id="st-sign" class="btn btn-primary">Sign Current Payload</button>
              <button type="button" id="st-tamper" class="btn">Simulate 1-Byte Tamper</button>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Live Verification</span><button type="button" id="st-copy" class="btn">Copy Output</button></h2>
            <div id="st-status" class="status-banner">Computing Web Crypto HMAC-SHA256...</div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Signature Match</div><div id="st-match" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Timestamp Drift</div><div id="st-drift" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Computed Digest &amp; Node.js Verification Snippet</span></div>
              <pre id="st-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const secretEl = root.querySelector("#st-secret");
      const headerEl = root.querySelector("#st-header");
      const tolEl = root.querySelector("#st-tol");
      const bodyEl = root.querySelector("#st-body");
      const statusEl = root.querySelector("#st-status");
      const matchEl = root.querySelector("#st-match");
      const driftEl = root.querySelector("#st-drift");
      const outEl = root.querySelector("#st-out");

      async function signSample() {
        const ts = Math.floor(Date.now() / 1000);
        const bytes = await hmacSha256Bytes(secretEl.value, `${ts}.${bodyEl.value}`);
        headerEl.value = `t=${ts},v1=${bytesToHex(bytes)}`;
        verify();
      }

      async function verify() {
        try {
          const hdr = headerEl.value.trim();
          const parts = hdr.split(",").map((p) => p.trim()).filter(Boolean);
          let ts = null;
          const v1s = [];
          parts.forEach((p) => {
            const idx = p.indexOf("=");
            if (idx > 0) {
              const k = p.slice(0, idx);
              const v = p.slice(idx + 1);
              if (k === "t") ts = v;
              if (k === "v1") v1s.push(v.toLowerCase());
            }
          });
          if (!ts || v1s.length === 0) {
            statusEl.className = "status-banner status-warn";
            statusEl.textContent = "MISSING HEADER FIELDS: Expected format t=<unix>,v1=<hex>";
            matchEl.textContent = "INVALID";
            driftEl.textContent = "N/A";
            outEl.textContent = "// Click 'Sign Current Payload' to generate a valid Stripe-Signature header.";
            return;
          }
          const expectedHex = bytesToHex(await hmacSha256Bytes(secretEl.value, `${ts}.${bodyEl.value}`));
          const matched = v1s.some((sig) => timingSafeEqualStr(sig, expectedHex));
          const now = Math.floor(Date.now() / 1000);
          const drift = Math.abs(now - Number(ts));
          const tol = Math.max(0, Number(tolEl.value) || 0);
          const withinTol = tol === 0 || drift <= tol;

          matchEl.textContent = matched ? "VALID" : "MISMATCH";
          driftEl.textContent = `${drift}s (${withinTol ? "OK" : "EXPIRED"})`;

          if (matched && withinTol) {
            statusEl.className = "status-banner status-ok";
            statusEl.textContent = "VERIFIED: Stripe HMAC-SHA256 signature matches and timestamp is within replay tolerance.";
          } else if (matched && !withinTol) {
            statusEl.className = "status-banner status-warn";
            statusEl.textContent = `REPLAY WARNING: Signature matches, but timestamp drift (${drift}s) exceeds ${tol}s tolerance.`;
          } else {
            statusEl.className = "status-banner status-err";
            statusEl.textContent = "INVALID SIGNATURE: Computed HMAC-SHA256 does not match any v1 digest in Stripe-Signature.";
          }

          outEl.textContent = [
            `# Computed Stripe v1 HMAC-SHA256`,
            `signed_payload = "${ts}." + rawBody`,
            `expected_v1    = ${expectedHex}`,
            `provided_v1    = ${v1s.join(", ")}`,
            ``,
            `// Production Node.js (Express raw body)`,
            `import crypto from "node:crypto";`,
            `const expected = crypto.createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET)`,
            `  .update(\`\${t}.\${rawBody}\`, "utf8").digest("hex");`,
            `const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));`
          ].join("\n");
        } catch (err) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = err.message;
        }
      }

      [secretEl, headerEl, tolEl, bodyEl].forEach((el) => el.addEventListener("input", verify));
      root.querySelector("#st-sign").addEventListener("click", signSample);
      root.querySelector("#st-tamper").addEventListener("click", () => {
        bodyEl.value = bodyEl.value.replace("9900", "9901");
        verify();
      });
      attachCopyHandler(root.querySelector("#st-copy"), () => outEl.textContent);
      signSample();
    },

    /* 2. Shopify Webhook HMAC Verifier */
    "shopify-webhook-hmac-verifier": function (root) {
      const samplePayload = JSON.stringify(
        { id: 820982911946154500, topic: "orders/paid", total_price: "149.00", currency: "USD" },
        null,
        2
      );
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Inputs</span></h2>
            <div class="field">
              <label for="sh-secret">Shopify Client Secret</label>
              <input id="sh-secret" class="input" type="text" value="shpss_demo_shopify_client_secret_42" />
            </div>
            <div class="field">
              <label for="sh-header">X-Shopify-Hmac-Sha256 (Base64)</label>
              <input id="sh-header" class="input" type="text" />
            </div>
            <div class="field">
              <label for="sh-body">Raw Webhook Body</label>
              <textarea id="sh-body" class="textarea">${escHtml(samplePayload)}</textarea>
            </div>
            <div class="btn-row">
              <button type="button" id="sh-sign" class="btn btn-primary">Sign Current Payload</button>
              <button type="button" id="sh-tamper" class="btn">Tamper Payload</button>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Verification Result</span><button type="button" id="sh-copy" class="btn">Copy Output</button></h2>
            <div id="sh-status" class="status-banner">Computing Base64 HMAC-SHA256...</div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Base64 Match</div><div id="sh-match" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Payload Bytes (UTF-8)</div><div id="sh-bytes" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Computed Base64 Digest &amp; Verification Code</span></div>
              <pre id="sh-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const secretEl = root.querySelector("#sh-secret");
      const headerEl = root.querySelector("#sh-header");
      const bodyEl = root.querySelector("#sh-body");
      const statusEl = root.querySelector("#sh-status");
      const matchEl = root.querySelector("#sh-match");
      const bytesEl = root.querySelector("#sh-bytes");
      const outEl = root.querySelector("#sh-out");

      async function signSample() {
        const b64 = bytesToBase64(await hmacSha256Bytes(secretEl.value, bodyEl.value));
        headerEl.value = b64;
        verify();
      }

      async function verify() {
        try {
          const expected = bytesToBase64(await hmacSha256Bytes(secretEl.value, bodyEl.value));
          const provided = headerEl.value.trim();
          const ok = timingSafeEqualStr(expected, provided);
          bytesEl.textContent = `${enc.encode(bodyEl.value).length} B`;
          matchEl.textContent = ok ? "VERIFIED" : "MISMATCH";
          statusEl.className = ok ? "status-banner status-ok" : "status-banner status-err";
          statusEl.textContent = ok
            ? "VERIFIED: X-Shopify-Hmac-Sha256 Base64 digest matches raw payload."
            : "MISMATCH: Provided Base64 header does not match computed HMAC-SHA256.";
          outEl.textContent = [
            `expected_base64 = ${expected}`,
            `provided_base64 = ${provided || "(empty)"}`,
            ``,
            `// Node.js / n8n Function Verification`,
            `import crypto from "node:crypto";`,
            `const digest = crypto.createHmac("sha256", process.env.SHOPIFY_CLIENT_SECRET)`,
            `  .update(rawBodyBuffer).digest("base64");`,
            `const valid = crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(req.headers["x-shopify-hmac-sha256"]));`
          ].join("\n");
        } catch (err) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = err.message;
        }
      }

      [secretEl, headerEl, bodyEl].forEach((el) => el.addEventListener("input", verify));
      root.querySelector("#sh-sign").addEventListener("click", signSample);
      root.querySelector("#sh-tamper").addEventListener("click", () => {
        bodyEl.value = bodyEl.value.replace("149.00", "14.90");
        verify();
      });
      attachCopyHandler(root.querySelector("#sh-copy"), () => outEl.textContent);
      signSample();
    },

    /* 3. GitHub Webhook Signature Checker */
    "github-webhook-signature-checker": function (root) {
      const samplePayload = JSON.stringify(
        { action: "published", release: { tag_name: "v1.4.0", draft: false }, repository: { full_name: "org/service-api" } },
        null,
        2
      );
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Inputs</span></h2>
            <div class="field">
              <label for="gh-secret">GitHub Webhook Secret</label>
              <input id="gh-secret" class="input" type="text" value="gh_wh_demo_secret_8842" />
            </div>
            <div class="field">
              <label for="gh-header">X-Hub-Signature-256 Header</label>
              <input id="gh-header" class="input" type="text" placeholder="sha256=..." />
            </div>
            <div class="field">
              <label for="gh-body">Raw JSON Payload</label>
              <textarea id="gh-body" class="textarea">${escHtml(samplePayload)}</textarea>
            </div>
            <div class="btn-row">
              <button type="button" id="gh-sign" class="btn btn-primary">Sign Current Payload</button>
              <button type="button" id="gh-tamper" class="btn">Tamper Tag</button>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Signature Check</span><button type="button" id="gh-copy" class="btn">Copy Output</button></h2>
            <div id="gh-status" class="status-banner">Computing sha256= digest...</div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Verification</div><div id="gh-match" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Prefix Check</div><div id="gh-prefix" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Computed Header &amp; Local curl Replay Command</span></div>
              <pre id="gh-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const secretEl = root.querySelector("#gh-secret");
      const headerEl = root.querySelector("#gh-header");
      const bodyEl = root.querySelector("#gh-body");
      const statusEl = root.querySelector("#gh-status");
      const matchEl = root.querySelector("#gh-match");
      const prefixEl = root.querySelector("#gh-prefix");
      const outEl = root.querySelector("#gh-out");

      async function signSample() {
        const hex = bytesToHex(await hmacSha256Bytes(secretEl.value, bodyEl.value));
        headerEl.value = `sha256=${hex}`;
        verify();
      }

      async function verify() {
        try {
          const expected = `sha256=${bytesToHex(await hmacSha256Bytes(secretEl.value, bodyEl.value))}`;
          const provided = headerEl.value.trim().toLowerCase();
          const hasPrefix = provided.startsWith("sha256=");
          const ok = hasPrefix && timingSafeEqualStr(expected, provided);
          prefixEl.textContent = hasPrefix ? "sha256= OK" : "MISSING sha256=";
          matchEl.textContent = ok ? "VALID" : "INVALID";
          statusEl.className = ok ? "status-banner status-ok" : "status-banner status-err";
          statusEl.textContent = ok
            ? "VALID: X-Hub-Signature-256 matches raw payload."
            : "INVALID: Header does not match computed sha256=<hmac> digest.";
          outEl.textContent = [
            `expected_header = ${expected}`,
            `provided_header = ${provided || "(empty)"}`,
            ``,
            `# Replay against local endpoint`,
            `curl -X POST http://127.0.0.1:5678/webhook/github \\`,
            `  -H "Content-Type: application/json" \\`,
            `  -H "X-GitHub-Event: release" \\`,
            `  -H "X-Hub-Signature-256: ${expected}" \\`,
            `  --data-binary @payload.json`
          ].join("\n");
        } catch (err) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = err.message;
        }
      }

      [secretEl, headerEl, bodyEl].forEach((el) => el.addEventListener("input", verify));
      root.querySelector("#gh-sign").addEventListener("click", signSample);
      root.querySelector("#gh-tamper").addEventListener("click", () => {
        bodyEl.value = bodyEl.value.replace("v1.4.0", "v1.4.1");
        verify();
      });
      attachCopyHandler(root.querySelector("#gh-copy"), () => outEl.textContent);
      signSample();
    },

    /* 4. n8n Exponential Backoff Calculator */
    "n8n-exponential-backoff-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Retry Policy Parameters</span></h2>
            <div class="field-row">
              <div class="field"><label for="bo-retries">Max Retries (1–15)</label><input id="bo-retries" class="input" type="number" min="1" max="15" value="8" /></div>
              <div class="field"><label for="bo-base">Initial Delay (sec)</label><input id="bo-base" class="input" type="number" min="1" value="15" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="bo-mult">Backoff Multiplier</label><input id="bo-mult" class="input" type="number" min="1.1" max="5" step="0.1" value="2.0" /></div>
              <div class="field"><label for="bo-cap">Max Delay Cap (sec)</label><input id="bo-cap" class="input" type="number" min="5" value="1800" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="bo-jitter">Jitter (+/- %)</label><input id="bo-jitter" class="input" type="number" min="0" max="50" value="25" /></div>
              <div class="field"><label for="bo-rate">Incoming Events / Hour</label><input id="bo-rate" class="input" type="number" min="1" value="400" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Outage Survival &amp; Schedule</span><button type="button" id="bo-copy" class="btn">Copy n8n Formula</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Outage Survival Window</div><div id="bo-surv" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Peak Queued Events</div><div id="bo-queue" class="kpi-value">--</div></div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Attempt</th><th>Base Delay</th><th>Jitter Range</th><th>Cumulative</th></tr></thead>
                <tbody id="bo-tbody"></tbody>
              </table>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>n8n Wait / Code Node Backoff Snippet</span></div>
              <pre id="bo-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const inputs = ["#bo-retries", "#bo-base", "#bo-mult", "#bo-cap", "#bo-jitter", "#bo-rate"].map((s) => root.querySelector(s));
      const survEl = root.querySelector("#bo-surv");
      const queueEl = root.querySelector("#bo-queue");
      const tbodyEl = root.querySelector("#bo-tbody");
      const outEl = root.querySelector("#bo-out");

      function calc() {
        const retries = Math.min(15, Math.max(1, Number(inputs[0].value) || 1));
        const base = Math.max(1, Number(inputs[1].value) || 1);
        const mult = Math.max(1.05, Number(inputs[2].value) || 2);
        const cap = Math.max(base, Number(inputs[3].value) || 60);
        const jitterPct = Math.min(50, Math.max(0, Number(inputs[4].value) || 0)) / 100;
        const rateHr = Math.max(1, Number(inputs[5].value) || 100);

        let cum = 0;
        const rows = [];
        for (let i = 1; i <= retries; i++) {
          const delay = Math.min(cap, base * Math.pow(mult, i - 1));
          const minD = delay * (1 - jitterPct);
          const maxD = delay * (1 + jitterPct);
          cum += delay;
          rows.push(`<tr><td>#${i}</td><td>${fmtDuration(delay)}</td><td>${fmtDuration(minD)} – ${fmtDuration(maxD)}</td><td>${fmtDuration(cum)}</td></tr>`);
        }

        tbodyEl.innerHTML = rows.join("");
        survEl.textContent = fmtDuration(cum);
        queueEl.textContent = fmtNum(Math.ceil((cum / 3600) * rateHr)) + " events";
        outEl.textContent = [
          `// n8n Code Node: Exponential Backoff with Jitter`,
          `const attempt = Number($json.attempt ?? 1);`,
          `const rawDelay = Math.min(${cap}, ${base} * Math.pow(${mult}, attempt - 1));`,
          `const jitter = 1 + ((Math.random() * 2 - 1) * ${jitterPct.toFixed(2)});`,
          `const waitSeconds = Math.max(1, Math.round(rawDelay * jitter));`,
          `const routeToDlq = attempt >= ${retries};`,
          `return [{ json: { ...$json, attempt: attempt + 1, waitSeconds, routeToDlq } }];`
        ].join("\n");
      }

      inputs.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#bo-copy"), () => outEl.textContent);
      calc();
    },

    /* 5. Webhook DLQ Sizing & Revenue Risk Calculator */
    "webhook-dlq-sizing-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Traffic &amp; Outage Profile</span></h2>
            <div class="field-row">
              <div class="field"><label for="dlq-rpm">Peak Webhooks / Minute</label><input id="dlq-rpm" class="input" type="number" min="1" value="120" /></div>
              <div class="field"><label for="dlq-kb">Avg Payload Size (KB)</label><input id="dlq-kb" class="input" type="number" min="0.5" step="0.5" value="8" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="dlq-hrs">Max Outage Duration (hours)</label><input id="dlq-hrs" class="input" type="number" min="0.5" step="0.5" value="6" /></div>
              <div class="field"><label for="dlq-ret">DLQ Retention (days)</label><input id="dlq-ret" class="input" type="number" min="1" value="30" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="dlq-val">Avg Value / Critical Event ($)</label><input id="dlq-val" class="input" type="number" min="0" value="49" /></div>
              <div class="field"><label for="dlq-crit">Revenue-Critical Events (%)</label><input id="dlq-crit" class="input" type="number" min="1" max="100" value="12" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>DLQ Sizing &amp; Exposure</span><button type="button" id="dlq-copy" class="btn">Copy Postgres DDL</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Buffered Events (Outage)</div><div id="dlq-ev" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Postgres Storage (w/ 2x idx)</div><div id="dlq-mb" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Revenue at Risk / Outage</div><div id="dlq-rev" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Recommended Replay Rate</div><div id="dlq-rep" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Production PostgreSQL Webhook DLQ Table DDL</span></div>
              <pre id="dlq-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const inputs = ["#dlq-rpm", "#dlq-kb", "#dlq-hrs", "#dlq-ret", "#dlq-val", "#dlq-crit"].map((s) => root.querySelector(s));
      const evEl = root.querySelector("#dlq-ev");
      const mbEl = root.querySelector("#dlq-mb");
      const revEl = root.querySelector("#dlq-rev");
      const repEl = root.querySelector("#dlq-rep");
      const outEl = root.querySelector("#dlq-out");

      function calc() {
        const rpm = Math.max(1, Number(inputs[0].value) || 1);
        const kb = Math.max(0.5, Number(inputs[1].value) || 1);
        const hrs = Math.max(0.25, Number(inputs[2].value) || 1);
        const retDays = Math.max(1, Number(inputs[3].value) || 14);
        const val = Math.max(0, Number(inputs[4].value) || 0);
        const critPct = Math.min(100, Math.max(0, Number(inputs[5].value) || 0)) / 100;

        const outageEvents = Math.round(rpm * 60 * hrs);
        const pgMB = (outageEvents * kb * 2.1) / 1024;
        const revRisk = outageEvents * critPct * val;
        const replayPerSec = Math.max(2, Math.ceil(outageEvents / 1800));

        evEl.textContent = fmtNum(outageEvents);
        mbEl.textContent = pgMB >= 1024 ? `${(pgMB / 1024).toFixed(2)} GB` : `${pgMB.toFixed(1)} MB`;
        revEl.textContent = fmtUSD(revRisk);
        repEl.textContent = `${fmtNum(replayPerSec)} ev/sec (30m drain)`;

        outEl.textContent = [
          `-- Sized for ${fmtNum(outageEvents)} events/outage (~${pgMB.toFixed(1)} MB w/ indexes), ${retDays}d retention`,
          `CREATE TABLE IF NOT EXISTS webhook_dlq (`,
          `  id BIGSERIAL PRIMARY KEY,`,
          `  provider TEXT NOT NULL,`,
          `  idempotency_key TEXT NOT NULL UNIQUE,`,
          `  headers JSONB NOT NULL DEFAULT '{}'::jsonb,`,
          `  raw_payload JSONB NOT NULL,`,
          `  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','retrying','resolved','dead')),`,
          `  attempt_count INT NOT NULL DEFAULT 0,`,
          `  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT now(),`,
          `  last_error TEXT,`,
          `  created_at TIMESTAMPTZ NOT NULL DEFAULT now()`,
          `);`,
          `CREATE INDEX IF NOT EXISTS idx_webhook_dlq_poll ON webhook_dlq (status, next_retry_at);`,
          `-- Auto-prune resolved rows older than ${retDays} days via pg_cron`
        ].join("\n");
      }

      inputs.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#dlq-copy"), () => outEl.textContent);
      calc();
    },

    /* 6. Idempotency Key SHA-256 Generator */
    "idempotency-key-sha256-generator": function (root) {
      const sample = JSON.stringify(
        { event: "invoice.paid", amount: 9900, customer_id: "cus_0192", timestamp: 1733530000, request_id: "req_abc123" },
        null,
        2
      );
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Key Inputs</span></h2>
            <div class="field-row">
              <div class="field"><label for="ik-ns">Namespace / Event Type</label><input id="ik-ns" class="input" type="text" value="stripe.invoice.paid" /></div>
              <div class="field"><label for="ik-tenant">Tenant / Account ID</label><input id="ik-tenant" class="input" type="text" value="org_prod_01" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ik-ignore">Ignored Volatile Fields (CSV)</label><input id="ik-ignore" class="input" type="text" value="timestamp,request_id,received_at" /></div>
              <div class="field"><label for="ik-fmt">Output Format</label>
                <select id="ik-fmt" class="select">
                  <option value="prefixed">Prefixed (idem_&lt;hex32&gt;)</option>
                  <option value="hex">Full SHA-256 Hex (64 chars)</option>
                  <option value="uuid">UUID-Style (8-4-4-4-12)</option>
                </select>
              </div>
            </div>
            <label class="check-item"><input id="ik-canon" type="checkbox" checked /><span>Canonicalize JSON key order &amp; strip ignored fields</span></label>
            <div class="field"><label for="ik-body">JSON Payload</label><textarea id="ik-body" class="textarea">${escHtml(sample)}</textarea></div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Deterministic Key</span><button type="button" id="ik-copy" class="btn">Copy Key &amp; SQL</button></h2>
            <div id="ik-status" class="status-banner status-ok">Ready</div>
            <div class="kpi-card"><div class="kpi-label">Generated Idempotency Key</div><div id="ik-key" class="kpi-value">--</div></div>
            <div class="code-wrap">
              <div class="code-head"><span>Canonical Input, Redis SET NX &amp; Postgres ON CONFLICT</span></div>
              <pre id="ik-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const nsEl = root.querySelector("#ik-ns");
      const tenantEl = root.querySelector("#ik-tenant");
      const ignoreEl = root.querySelector("#ik-ignore");
      const fmtEl = root.querySelector("#ik-fmt");
      const canonEl = root.querySelector("#ik-canon");
      const bodyEl = root.querySelector("#ik-body");
      const statusEl = root.querySelector("#ik-status");
      const keyEl = root.querySelector("#ik-key");
      const outEl = root.querySelector("#ik-out");

      async function calc() {
        try {
          let payloadStr = bodyEl.value.trim();
          if (canonEl.checked) {
            const parsed = JSON.parse(payloadStr);
            const ignored = new Set(ignoreEl.value.split(",").map((s) => s.trim()).filter(Boolean));
            payloadStr = JSON.stringify(canonicalizeJson(parsed, ignored));
          }
          const preimage = `${nsEl.value.trim()}|${tenantEl.value.trim()}|${payloadStr}`;
          const hex = await sha256Hex(preimage);
          let key = hex;
          if (fmtEl.value === "prefixed") key = `idem_${hex.slice(0, 32)}`;
          if (fmtEl.value === "uuid") {
            key = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
          }
          keyEl.textContent = key;
          statusEl.className = "status-banner status-ok";
          statusEl.textContent = "SHA-256 deterministic key generated locally.";
          outEl.textContent = [
            `# Idempotency Key`,
            `${key}`,
            ``,
            `# Canonical Preimage`,
            `${preimage}`,
            ``,
            `# Redis atomic lock (24h TTL)`,
            `SET "lock:${key}" "1" NX EX 86400`,
            ``,
            `-- PostgreSQL atomic deduplication`,
            `INSERT INTO processed_webhooks (idempotency_key, namespace, tenant_id)`,
            `VALUES ('${key}', '${nsEl.value.trim().replace(/'/g, "''")}', '${tenantEl.value.trim().replace(/'/g, "''")}')`,
            `ON CONFLICT (idempotency_key) DO NOTHING`,
            `RETURNING idempotency_key;`
          ].join("\n");
        } catch (err) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = `JSON Parse Error: ${err.message}`;
        }
      }

      [nsEl, tenantEl, ignoreEl, fmtEl, canonEl, bodyEl].forEach((el) => {
        el.addEventListener("input", calc);
        el.addEventListener("change", calc);
      });
      attachCopyHandler(root.querySelector("#ik-copy"), () => outEl.textContent);
      calc();
    },

    /* 7. Supabase Multi-Tenant Org RLS Generator */
    "supabase-multitenant-org-rls-generator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Schema Configuration</span></h2>
            <div class="field-row">
              <div class="field"><label for="mt-schema">Schema</label><input id="mt-schema" class="input" value="public" /></div>
              <div class="field"><label for="mt-table">Target Table</label><input id="mt-table" class="input" value="invoices" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="mt-orgcol">Tenant Column</label><input id="mt-orgcol" class="input" value="org_id" /></div>
              <div class="field"><label for="mt-mem">Membership Table</label><input id="mt-mem" class="input" value="org_memberships" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="mt-roles">Write Roles (CSV)</label><input id="mt-roles" class="input" value="owner,admin" /></div>
              <div class="field"><label for="mt-rolecol">Role Column</label><input id="mt-rolecol" class="input" value="role" /></div>
            </div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="mt-force" type="checkbox" checked /><span>Add FORCE ROW LEVEL SECURITY</span></label>
              <label class="check-item"><input id="mt-idx" type="checkbox" checked /><span>Include Covering Indexes</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Production SQL Migration</span><button type="button" id="mt-copy" class="btn btn-primary">Copy SQL</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>Multi-Tenant RLS (InitPlan Optimized)</span></div>
              <pre id="mt-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#mt-schema", "#mt-table", "#mt-orgcol", "#mt-mem", "#mt-roles", "#mt-rolecol", "#mt-force", "#mt-idx"].map((s) => root.querySelector(s));
      const outEl = root.querySelector("#mt-out");

      function render() {
        const schema = safeIdent(els[0].value, "public");
        const table = safeIdent(els[1].value, "invoices");
        const orgCol = safeIdent(els[2].value, "org_id");
        const memTable = safeIdent(els[3].value, "org_memberships");
        const roles = els[4].value.split(",").map((r) => safeIdent(r, "")).filter(Boolean);
        const roleCol = safeIdent(els[5].value, "role");
        const force = els[6].checked;
        const addIdx = els[7].checked;
        const roleArr = (roles.length ? roles : ["owner", "admin"]).map((r) => `'${r}'`).join(", ");

        const lines = [
          `-- Multi-tenant Org RLS for ${schema}.${table}`,
          `ALTER TABLE ${schema}.${table} ENABLE ROW LEVEL SECURITY;`,
          force ? `ALTER TABLE ${schema}.${table} FORCE ROW LEVEL SECURITY;` : `-- Optional: ALTER TABLE ${schema}.${table} FORCE ROW LEVEL SECURITY;`,
          ``,
          `-- 1. SELECT: Any active member of the organization`,
          `CREATE POLICY "${table}_org_select" ON ${schema}.${table}`,
          `  FOR SELECT TO authenticated`,
          `  USING (`,
          `    EXISTS (`,
          `      SELECT 1 FROM ${schema}.${memTable} m`,
          `      WHERE m.${orgCol} = ${table}.${orgCol}`,
          `        AND m.user_id = (SELECT auth.uid())`,
          `    )`,
          `  );`,
          ``,
          `-- 2. INSERT: Restricted to ${roleArr}`,
          `CREATE POLICY "${table}_org_insert" ON ${schema}.${table}`,
          `  FOR INSERT TO authenticated`,
          `  WITH CHECK (`,
          `    EXISTS (`,
          `      SELECT 1 FROM ${schema}.${memTable} m`,
          `      WHERE m.${orgCol} = ${table}.${orgCol}`,
          `        AND m.user_id = (SELECT auth.uid())`,
          `        AND m.${roleCol} = ANY (ARRAY[${roleArr}])`,
          `    )`,
          `  );`,
          ``,
          `-- 3. UPDATE: Both USING and WITH CHECK prevent cross-tenant org_id reassignment`,
          `CREATE POLICY "${table}_org_update" ON ${schema}.${table}`,
          `  FOR UPDATE TO authenticated`,
          `  USING (`,
          `    EXISTS (`,
          `      SELECT 1 FROM ${schema}.${memTable} m`,
          `      WHERE m.${orgCol} = ${table}.${orgCol}`,
          `        AND m.user_id = (SELECT auth.uid())`,
          `        AND m.${roleCol} = ANY (ARRAY[${roleArr}])`,
          `    )`,
          `  )`,
          `  WITH CHECK (`,
          `    EXISTS (`,
          `      SELECT 1 FROM ${schema}.${memTable} m`,
          `      WHERE m.${orgCol} = ${table}.${orgCol}`,
          `        AND m.user_id = (SELECT auth.uid())`,
          `        AND m.${roleCol} = ANY (ARRAY[${roleArr}])`,
          `    )`,
          `  );`,
          ``,
          `-- 4. DELETE: Restricted to ${roleArr}`,
          `CREATE POLICY "${table}_org_delete" ON ${schema}.${table}`,
          `  FOR DELETE TO authenticated`,
          `  USING (`,
          `    EXISTS (`,
          `      SELECT 1 FROM ${schema}.${memTable} m`,
          `      WHERE m.${orgCol} = ${table}.${orgCol}`,
          `        AND m.user_id = (SELECT auth.uid())`,
          `        AND m.${roleCol} = ANY (ARRAY[${roleArr}])`,
          `    )`,
          `  );`
        ];

        if (addIdx) {
          lines.push(
            ``,
            `-- Performance indexes for RLS predicates`,
            `CREATE INDEX IF NOT EXISTS idx_${table}_${orgCol} ON ${schema}.${table} (${orgCol});`,
            `CREATE INDEX IF NOT EXISTS idx_${memTable}_user_org ON ${schema}.${memTable} (user_id, ${orgCol}, ${roleCol});`
          );
        }
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#mt-copy"), () => outEl.textContent);
      render();
    },

    /* 8. Supabase User-Owned RLS Builder */
    "supabase-user-owned-rls-builder": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Table &amp; Operations</span></h2>
            <div class="field-row">
              <div class="field"><label for="uo-schema">Schema</label><input id="uo-schema" class="input" value="public" /></div>
              <div class="field"><label for="uo-table">Table Name</label><input id="uo-table" class="input" value="user_notes" /></div>
            </div>
            <div class="field"><label for="uo-col">Owner UUID Column</label><input id="uo-col" class="input" value="user_id" /></div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="uo-sel" type="checkbox" checked /><span>SELECT (owner)</span></label>
              <label class="check-item"><input id="uo-ins" type="checkbox" checked /><span>INSERT (owner)</span></label>
              <label class="check-item"><input id="uo-upd" type="checkbox" checked /><span>UPDATE (owner)</span></label>
              <label class="check-item"><input id="uo-del" type="checkbox" checked /><span>DELETE (owner)</span></label>
              <label class="check-item"><input id="uo-pub" type="checkbox" /><span>Allow Public Read (is_public)</span></label>
              <label class="check-item"><input id="uo-soft" type="checkbox" /><span>Soft Delete (deleted_at IS NULL)</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Generated CRUD SQL</span><button type="button" id="uo-copy" class="btn btn-primary">Copy SQL</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>User-Owned RLS Policies</span></div>
              <pre id="uo-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const ids = ["#uo-schema", "#uo-table", "#uo-col", "#uo-sel", "#uo-ins", "#uo-upd", "#uo-del", "#uo-pub", "#uo-soft"];
      const els = ids.map((s) => root.querySelector(s));
      const outEl = root.querySelector("#uo-out");

      function render() {
        const schema = safeIdent(els[0].value, "public");
        const table = safeIdent(els[1].value, "user_notes");
        const col = safeIdent(els[2].value, "user_id");
        const [sel, ins, upd, del, pub, soft] = els.slice(3).map((e) => e.checked);
        const softCond = soft ? " AND deleted_at IS NULL" : "";
        const lines = [
          `-- User-owned Row Level Security for ${schema}.${table}`,
          `ALTER TABLE ${schema}.${table} ENABLE ROW LEVEL SECURITY;`,
          `CREATE INDEX IF NOT EXISTS idx_${table}_${col} ON ${schema}.${table} (${col});`,
          ``
        ];

        if (sel) {
          lines.push(
            `CREATE POLICY "${table}_select_own" ON ${schema}.${table}`,
            `  FOR SELECT TO authenticated`,
            `  USING ((SELECT auth.uid()) = ${col}${softCond});`,
            ``
          );
        }
        if (pub) {
          lines.push(
            `CREATE POLICY "${table}_select_public" ON ${schema}.${table}`,
            `  FOR SELECT TO anon, authenticated`,
            `  USING (is_public = true${softCond});`,
            ``
          );
        }
        if (ins) {
          lines.push(
            `CREATE POLICY "${table}_insert_own" ON ${schema}.${table}`,
            `  FOR INSERT TO authenticated`,
            `  WITH CHECK ((SELECT auth.uid()) = ${col});`,
            ``
          );
        }
        if (upd) {
          lines.push(
            `CREATE POLICY "${table}_update_own" ON ${schema}.${table}`,
            `  FOR UPDATE TO authenticated`,
            `  USING ((SELECT auth.uid()) = ${col}${softCond})`,
            `  WITH CHECK ((SELECT auth.uid()) = ${col});`,
            ``
          );
        }
        if (del) {
          lines.push(
            `CREATE POLICY "${table}_delete_own" ON ${schema}.${table}`,
            `  FOR DELETE TO authenticated`,
            `  USING ((SELECT auth.uid()) = ${col});`
          );
        }
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#uo-copy"), () => outEl.textContent);
      render();
    },

    /* 9. Supabase Storage Bucket RLS Generator */
    "supabase-storage-bucket-rls-generator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Bucket Policy Settings</span></h2>
            <div class="field"><label for="sb-bucket">Bucket ID</label><input id="sb-bucket" class="input" value="user-uploads" /></div>
            <div class="field"><label for="sb-pattern">Folder Isolation Pattern</label>
              <select id="sb-pattern" class="select">
                <option value="user-folder">Private User Folder (&lt;auth.uid()&gt;/*)</option>
                <option value="org-folder">Multi-Tenant Org Folder (&lt;org_id&gt;/*)</option>
                <option value="public-read">Public Read + Auth User Folder Write</option>
              </select>
            </div>
            <div class="field"><label for="sb-ext">Allowed Extensions (CSV, optional)</label><input id="sb-ext" class="input" value="pdf,png,jpg,webp" /></div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="sb-sel" type="checkbox" checked /><span>SELECT (download/list)</span></label>
              <label class="check-item"><input id="sb-ins" type="checkbox" checked /><span>INSERT (upload)</span></label>
              <label class="check-item"><input id="sb-upd" type="checkbox" checked /><span>UPDATE (upsert/overwrite)</span></label>
              <label class="check-item"><input id="sb-del" type="checkbox" checked /><span>DELETE (remove)</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>storage.objects SQL</span><button type="button" id="sb-copy" class="btn btn-primary">Copy SQL</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>Supabase Storage Bucket RLS Policies</span></div>
              <pre id="sb-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const ids = ["#sb-bucket", "#sb-pattern", "#sb-ext", "#sb-sel", "#sb-ins", "#sb-upd", "#sb-del"];
      const els = ids.map((s) => root.querySelector(s));
      const outEl = root.querySelector("#sb-out");

      function render() {
        const bucket = safeBucket(els[0].value, "user-uploads");
        const pattern = els[1].value;
        const exts = els[2].value.split(",").map((e) => e.trim().toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
        const [sel, ins, upd, del] = els.slice(3).map((e) => e.checked);

        const ownerCheck =
          pattern === "org-folder"
            ? `EXISTS (\n      SELECT 1 FROM public.org_memberships m\n      WHERE m.org_id::text = (storage.foldername(name))[1]\n        AND m.user_id = (SELECT auth.uid())\n    )`
            : `(storage.foldername(name))[1] = (SELECT auth.uid())::text`;

        const extGuard = exts.length
          ? `\n    AND lower(storage.extension(name)) = ANY (ARRAY[${exts.map((x) => `'${x}'`).join(", ")}])`
          : "";

        const lines = [
          `-- Supabase Storage RLS for bucket '${bucket}'`,
          `-- Enforce path format: <prefix>/filename.ext`,
          ``
        ];

        if (sel) {
          if (pattern === "public-read") {
            lines.push(
              `CREATE POLICY "${bucket}_public_read" ON storage.objects`,
              `  FOR SELECT TO anon, authenticated`,
              `  USING (bucket_id = '${bucket}');`,
              ``
            );
          } else {
            lines.push(
              `CREATE POLICY "${bucket}_select" ON storage.objects`,
              `  FOR SELECT TO authenticated`,
              `  USING (\n    bucket_id = '${bucket}'\n    AND ${ownerCheck}\n  );`,
              ``
            );
          }
        }
        if (ins) {
          lines.push(
            `CREATE POLICY "${bucket}_insert" ON storage.objects`,
            `  FOR INSERT TO authenticated`,
            `  WITH CHECK (\n    bucket_id = '${bucket}'\n    AND ${ownerCheck}${extGuard}\n  );`,
            ``
          );
        }
        if (upd) {
          lines.push(
            `CREATE POLICY "${bucket}_update" ON storage.objects`,
            `  FOR UPDATE TO authenticated`,
            `  USING (\n    bucket_id = '${bucket}'\n    AND ${ownerCheck}\n  )`,
            `  WITH CHECK (\n    bucket_id = '${bucket}'\n    AND ${ownerCheck}${extGuard}\n  );`,
            ``
          );
        }
        if (del) {
          lines.push(
            `CREATE POLICY "${bucket}_delete" ON storage.objects`,
            `  FOR DELETE TO authenticated`,
            `  USING (\n    bucket_id = '${bucket}'\n    AND ${ownerCheck}\n  );`
          );
        }
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#sb-copy"), () => outEl.textContent);
      render();
    },

    /* 10. Supabase JWT Claim RLS Builder */
    "supabase-jwt-claim-rls-builder": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>JWT Claim Policy Config</span></h2>
            <div class="field-row">
              <div class="field"><label for="jc-schema">Schema</label><input id="jc-schema" class="input" value="public" /></div>
              <div class="field"><label for="jc-table">Table Name</label><input id="jc-table" class="input" value="audit_logs" /></div>
            </div>
            <div class="field"><label for="jc-source">JWT Claim Source</label>
              <select id="jc-source" class="select">
                <option value="app_metadata">app_metadata (Recommended - Server Only)</option>
                <option value="top_level">Top-Level Custom Auth Hook Claim</option>
                <option value="user_metadata">user_metadata (UNSAFE - Demo Warning)</option>
              </select>
            </div>
            <div class="field-row">
              <div class="field"><label for="jc-key">Claim Key</label><input id="jc-key" class="input" value="role" /></div>
              <div class="field"><label for="jc-vals">Allowed Values (CSV)</label><input id="jc-vals" class="input" value="admin,security_ops" /></div>
            </div>
            <div class="field"><label for="jc-op">SQL Operation</label>
              <select id="jc-op" class="select">
                <option value="SELECT">FOR SELECT</option>
                <option value="INSERT">FOR INSERT</option>
                <option value="UPDATE">FOR UPDATE</option>
                <option value="DELETE">FOR DELETE</option>
              </select>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Claim-Scoped SQL</span><button type="button" id="jc-copy" class="btn btn-primary">Copy SQL</button></h2>
            <div id="jc-warn" class="status-banner status-ok">Safe claim source selected.</div>
            <div class="code-wrap">
              <div class="code-head"><span>auth.jwt() RLS Policy SQL</span></div>
              <pre id="jc-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const ids = ["#jc-schema", "#jc-table", "#jc-source", "#jc-key", "#jc-vals", "#jc-op"];
      const els = ids.map((s) => root.querySelector(s));
      const warnEl = root.querySelector("#jc-warn");
      const outEl = root.querySelector("#jc-out");

      function render() {
        const schema = safeIdent(els[0].value, "public");
        const table = safeIdent(els[1].value, "audit_logs");
        const source = els[2].value;
        const key = safeIdent(els[3].value, "role");
        const vals = els[4].value.split(",").map((v) => v.trim().replace(/'/g, "")).filter(Boolean);
        const op = els[5].value;
        const arr = (vals.length ? vals : ["admin"]).map((v) => `'${v}'`).join(", ");

        let expr = `((SELECT auth.jwt()) -> 'app_metadata' ->> '${key}')`;
        if (source === "top_level") {
          expr = `((SELECT auth.jwt()) ->> '${key}')`;
          warnEl.className = "status-banner status-ok";
          warnEl.textContent = "SAFE: Top-level claims injected by a Supabase Custom Access Token Auth Hook cannot be forged by clients.";
        } else if (source === "user_metadata") {
          expr = `((SELECT auth.jwt()) -> 'app_metadata' ->> '${key}')`;
          warnEl.className = "status-banner status-err";
          warnEl.textContent = "CRITICAL WARNING: user_metadata is user-editable via auth.updateUser()! Generated SQL was auto-hardened to app_metadata.";
        } else {
          warnEl.className = "status-banner status-ok";
          warnEl.textContent = "SAFE: app_metadata is only writable via service_role / Admin API.";
        }

        const pred = `${expr} = ANY (ARRAY[${arr}])`;
        let clause = `  USING (${pred});`;
        if (op === "INSERT") clause = `  WITH CHECK (${pred});`;
        if (op === "UPDATE") clause = `  USING (${pred})\n  WITH CHECK (${pred});`;

        outEl.textContent = [
          `-- JWT Claim RLS policy for ${schema}.${table}`,
          `ALTER TABLE ${schema}.${table} ENABLE ROW LEVEL SECURITY;`,
          ``,
          `CREATE POLICY "${table}_jwt_${op.toLowerCase()}" ON ${schema}.${table}`,
          `  FOR ${op} TO authenticated`,
          clause
        ].join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#jc-copy"), () => outEl.textContent);
      render();
    },

    /* 11. PostgreSQL RLS Bypass & Hardening Checklist */
    "postgres-rls-bypass-checklist": function (root) {
      const checks = [
        { id: "c1", w: 15, sev: "CRITICAL", label: "RLS enabled on 100% of exposed public schema tables", sql: "-- Find public tables missing RLS:\nSELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false;" },
        { id: "c2", w: 10, sev: "HIGH", label: "FORCE ROW LEVEL SECURITY set on sensitive financial/PII tables", sql: "ALTER TABLE public.invoices FORCE ROW LEVEL SECURITY;" },
        { id: "c3", w: 15, sev: "CRITICAL", label: "All SECURITY DEFINER functions lock SET search_path = ''", sql: "-- Audit SECURITY DEFINER functions without fixed search_path:\nSELECT proname, prosecdef, proconfig FROM pg_proc WHERE prosecdef = true AND (proconfig IS NULL OR NOT ('search_path=' = ANY(proconfig)));" },
        { id: "c4", w: 15, sev: "CRITICAL", label: "PostgreSQL views use WITH (security_invoker = true)", sql: "-- Convert privileged views to caller-scoped RLS (PG15+):\nALTER VIEW public.my_view SET (security_invoker = true);" },
        { id: "c5", w: 10, sev: "CRITICAL", label: "Zero RLS policies trust user_metadata claims", sql: "-- Inspect policies referencing user_metadata:\nSELECT schemaname, tablename, policyname, qual, with_check FROM pg_policies WHERE qual ILIKE '%user_metadata%' OR with_check ILIKE '%user_metadata%';" },
        { id: "c6", w: 10, sev: "HIGH", label: "UPDATE policies specify BOTH USING and WITH CHECK", sql: "-- Audit UPDATE policies missing WITH CHECK:\nSELECT tablename, policyname FROM pg_policies WHERE cmd = 'UPDATE' AND with_check IS NULL;" },
        { id: "c7", w: 8, sev: "HIGH", label: "anon role stripped of write/execute grants on private tables & RPCs", sql: "REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;\nREVOKE EXECUTE ON FUNCTION public.admin_rpc() FROM anon, authenticated;" },
        { id: "c8", w: 7, sev: "HIGH", label: "service_role key never bundled in client/browser code", sql: "-- Verify CI secret scan blocks SUPABASE_SERVICE_ROLE_KEY in frontend bundles." },
        { id: "c9", w: 5, sev: "MED", label: "B-tree indexes exist on all RLS join/filter columns (user_id, org_id)", sql: "CREATE INDEX IF NOT EXISTS idx_rls_owner ON public.target_table (user_id);" },
        { id: "c10", w: 5, sev: "MED", label: "Automated cross-tenant negative tests run in CI (User A != User B)", sql: "-- Run pgTAP or automated anon/authenticated JWT negative assertions before merge." }
      ];

      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>10-Point RLS Audit Controls</span></h2>
            <div class="checklist-stack" id="chk-list">
              ${checks
                .map(
                  (c, idx) => `
                <label class="check-item">
                  <input type="checkbox" data-chk="${c.id}" ${idx < 3 ? "checked" : ""} />
                  <span><strong>[${c.sev}]</strong> ${escHtml(c.label)}<span class="checklist-meta">Weight: ${c.w} pts</span></span>
                </label>`
                )
                .join("")}
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Audit Score &amp; SQL Fixes</span><button type="button" id="chk-copy" class="btn btn-primary">Copy Remediation SQL</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Security Score</div><div id="chk-score" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Posture Grade</div><div id="chk-grade" class="kpi-value">--</div></div>
            </div>
            <div id="chk-status" class="status-banner"></div>
            <div class="code-wrap">
              <div class="code-head"><span>Targeted SQL Remediation for Unchecked Controls</span></div>
              <pre id="chk-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const scoreEl = root.querySelector("#chk-score");
      const gradeEl = root.querySelector("#chk-grade");
      const statusEl = root.querySelector("#chk-status");
      const outEl = root.querySelector("#chk-out");
      const boxes = Array.from(root.querySelectorAll("[data-chk]"));

      function update() {
        let score = 0;
        const missing = [];
        checks.forEach((c, i) => {
          if (boxes[i].checked) score += c.w;
          else missing.push(c);
        });
        const grade = score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "F";
        const critOpen = missing.filter((m) => m.sev === "CRITICAL").length;
        scoreEl.textContent = `${score} / 100`;
        gradeEl.textContent = `${grade} (${critOpen} critical open)`;
        if (critOpen > 0) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = `BLOCK LAUNCH: ${critOpen} CRITICAL RLS bypass vector(s) remain unchecked.`;
        } else if (missing.length > 0) {
          statusEl.className = "status-banner status-warn";
          statusEl.textContent = `HARDENING NEEDED: ${missing.length} non-critical control(s) remaining.`;
        } else {
          statusEl.className = "status-banner status-ok";
          statusEl.textContent = "PASS: All 10 PostgreSQL RLS hardening controls verified.";
        }
        outEl.textContent = missing.length
          ? missing.map((m) => `-- [${m.sev}] ${m.label}\n${m.sql}`).join("\n\n")
          : "-- All 10 controls checked! Re-run this audit after every schema migration.";
      }

      boxes.forEach((b) => b.addEventListener("change", update));
      attachCopyHandler(root.querySelector("#chk-copy"), () => outEl.textContent);
      update();
    },

    /* 12. Supabase Anon Exposure & Blast-Radius Estimator */
    "supabase-anon-exposure-estimator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Public Schema Inventory</span></h2>
            <div class="field-row">
              <div class="field"><label for="ae-total">Total public Tables</label><input id="ae-total" class="input" type="number" min="1" value="18" /></div>
              <div class="field"><label for="ae-rls">Tables w/ RLS Enabled</label><input id="ae-rls" class="input" type="number" min="0" value="14" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ae-true">Tables w/ USING (true)</label><input id="ae-true" class="input" type="number" min="0" value="2" /></div>
              <div class="field"><label for="ae-pii">Exposed PII/Billing Tables</label><input id="ae-pii" class="input" type="number" min="0" value="1" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ae-rows">Avg Rows / Table</label><input id="ae-rows" class="input" type="number" min="1" value="12500" /></div>
              <div class="field"><label for="ae-bkt">Public Storage Buckets</label><input id="ae-bkt" class="input" type="number" min="0" value="1" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Blast-Radius Assessment</span><button type="button" id="ae-copy" class="btn">Copy Lockdown SQL</button></h2>
            <div id="ae-status" class="status-banner"></div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">RLS Coverage</div><div id="ae-cov" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Exposed Tables</div><div id="ae-exp" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Scrapeable Rows (anon)</div><div id="ae-scrape" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Blast Radius Tier</div><div id="ae-tier" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Immediate PostgREST Exposure Discovery SQL</span></div>
              <pre id="ae-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#ae-total", "#ae-rls", "#ae-true", "#ae-pii", "#ae-rows", "#ae-bkt"].map((s) => root.querySelector(s));
      const statusEl = root.querySelector("#ae-status");
      const covEl = root.querySelector("#ae-cov");
      const expEl = root.querySelector("#ae-exp");
      const scrapeEl = root.querySelector("#ae-scrape");
      const tierEl = root.querySelector("#ae-tier");
      const outEl = root.querySelector("#ae-out");

      function calc() {
        const total = Math.max(1, Number(els[0].value) || 1);
        const rls = Math.min(total, Math.max(0, Number(els[1].value) || 0));
        const usingTrue = Math.min(rls, Math.max(0, Number(els[2].value) || 0));
        const pii = Math.max(0, Number(els[3].value) || 0);
        const rows = Math.max(0, Number(els[4].value) || 0);
        const buckets = Math.max(0, Number(els[5].value) || 0);

        const unprot = total - rls;
        const exposedTables = unprot + usingTrue;
        const covPct = (rls / total) * 100;
        const scrapeable = exposedTables * rows;

        let tier = "LOW";
        let cls = "status-ok";
        if (pii > 0 || unprot >= 3) {
          tier = "CRITICAL";
          cls = "status-err";
        } else if (unprot > 0 || usingTrue > 2) {
          tier = "HIGH";
          cls = "status-err";
        } else if (usingTrue > 0 || buckets > 1) {
          tier = "MODERATE";
          cls = "status-warn";
        }

        covEl.textContent = `${covPct.toFixed(1)}%`;
        expEl.textContent = `${exposedTables} (${unprot} no-RLS + ${usingTrue} open)`;
        scrapeEl.textContent = fmtNum(scrapeable);
        tierEl.textContent = tier;
        statusEl.className = `status-banner ${cls}`;
        statusEl.textContent =
          tier === "CRITICAL"
            ? `CRITICAL EXPOSURE: ${unprot} table(s) lack RLS and ${pii} PII/billing table(s) are reachable via public anon JWT.`
            : tier === "HIGH"
            ? `HIGH RISK: ${exposedTables} table(s) readable via PostgREST /rest/v1/ without tenant isolation.`
            : `CONTROLLED: Verify remaining ${usingTrue} intentional public-read tables and ${buckets} public bucket(s).`;

        outEl.textContent = [
          `-- 1. List every public table missing Row Level Security`,
          `SELECT schemaname, tablename`,
          `FROM pg_tables`,
          `WHERE schemaname = 'public' AND rowsecurity = false;`,
          ``,
          `-- 2. List overly permissive USING (true) policies`,
          `SELECT tablename, policyname, roles, cmd, qual`,
          `FROM pg_policies`,
          `WHERE schemaname = 'public' AND (qual = 'true' OR with_check = 'true');`,
          ``,
          `-- 3. Bulk-enable RLS on every unprotected public table (test in staging first)`,
          `DO $$ DECLARE r RECORD; BEGIN`,
          `  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false LOOP`,
          `    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);`,
          `  END LOOP;`,
          `END $$;`
        ].join("\n");
      }

      els.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#ae-copy"), () => outEl.textContent);
      calc();
    },

    /* 13. MCP server.json Manifest Validator */
    "mcp-server-json-manifest-validator": function (root) {
      const validSample = JSON.stringify(
        {
          name: "io.github.pabloian92/webhook-endpoint-auditor",
          version: "1.2.0",
          description: "Audits webhook endpoints for TLS, latency, HMAC replay handling, and SSRF-safe egress.",
          transport: "streamable-http",
          security: { ssrf_guard: "Blocks RFC1918, loopback, link-local, and cloud metadata IPs before HTTP connect." },
          tools: [
            {
              name: "audit_webhook_endpoint",
              description: "Run non-destructive TLS and latency diagnostics on an HTTPS webhook URL.",
              inputSchema: {
                type: "object",
                properties: {
                  target_url: { type: "string", description: "Public HTTPS webhook endpoint URL (SSRF-validated)." }
                },
                required: ["target_url"]
              }
            }
          ]
        },
        null,
        2
      );
      const brokenSample = JSON.stringify(
        {
          name: "my-mcp",
          version: "latest",
          transport: "sse",
          tools: [
            {
              name: "fetch_url",
              description: "Fetches URL",
              inputSchema: { type: "string", properties: { endpoint_url: {} } }
            }
          ]
        },
        null,
        2
      );

      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>MCP server.json Manifest</span></h2>
            <div class="btn-row">
              <button type="button" id="mv-valid" class="btn btn-primary">Load Valid Preset</button>
              <button type="button" id="mv-broken" class="btn">Load Broken Preset</button>
            </div>
            <div class="field">
              <label for="mv-json">Manifest JSON</label>
              <textarea id="mv-json" class="textarea" style="min-height:260px">${escHtml(validSample)}</textarea>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Validation Report</span><button type="button" id="mv-copy" class="btn">Copy Report</button></h2>
            <div id="mv-status" class="status-banner">Validating...</div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Manifest Score</div><div id="mv-score" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Tools Audited</div><div id="mv-tools" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Checks (Schema, SemVer, Transport &amp; SSRF Guardrails)</span></div>
              <pre id="mv-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const jsonEl = root.querySelector("#mv-json");
      const statusEl = root.querySelector("#mv-status");
      const scoreEl = root.querySelector("#mv-score");
      const toolsEl = root.querySelector("#mv-tools");
      const outEl = root.querySelector("#mv-out");

      function validate() {
        const errors = [];
        const warns = [];
        const passes = [];
        let doc;
        try {
          doc = JSON.parse(jsonEl.value);
        } catch (e) {
          statusEl.className = "status-banner status-err";
          statusEl.textContent = `INVALID JSON: ${e.message}`;
          scoreEl.textContent = "0 / 100";
          toolsEl.textContent = "0";
          outEl.textContent = `[FAIL] JSON syntax error: ${e.message}`;
          return;
        }

        if (typeof doc.name === "string" && doc.name.includes("/")) passes.push("Namespaced server name present");
        else if (typeof doc.name === "string" && doc.name.trim()) warns.push("Server name should be reverse-DNS namespaced (e.g. io.github.org/name)");
        else errors.push("Missing required string field: name");

        if (typeof doc.version === "string" && /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(doc.version)) passes.push(`Valid SemVer version (${doc.version})`);
        else errors.push(`Invalid or missing SemVer version: '${doc.version || ""}' (expected MAJOR.MINOR.PATCH)`);

        if (typeof doc.description === "string" && doc.description.trim().length >= 20) passes.push("Clear server description (>=20 chars)");
        else warns.push("Missing or too-short server description (<20 chars)");

        const transport = doc.transport || (doc.remotes && doc.remotes[0] && doc.remotes[0].transport_type);
        if (transport === "stdio" || transport === "streamable-http") passes.push(`Modern MCP transport declared: ${transport}`);
        else if (transport === "sse") warns.push("Legacy 'sse' transport detected; migrate to 'streamable-http'");
        else errors.push("Missing valid transport ('stdio' or 'streamable-http')");

        const tools = Array.isArray(doc.tools) ? doc.tools : [];
        toolsEl.textContent = String(tools.length);
        if (tools.length === 0) errors.push("No tools declared in 'tools' array");

        let urlInputsFound = false;
        tools.forEach((t, idx) => {
          const label = t && t.name ? t.name : `tools[${idx}]`;
          if (!t.description || t.description.length < 15) warns.push(`Tool '${label}' has short or missing description`);
          const sc = t.inputSchema;
          if (!sc || typeof sc !== "object") {
            errors.push(`Tool '${label}' missing inputSchema object`);
            return;
          }
          if (sc.type !== "object") errors.push(`Tool '${label}' inputSchema.type must be 'object' (got '${sc.type}')`);
          else passes.push(`Tool '${label}' declares object inputSchema`);
          const props = sc.properties || {};
          Object.keys(props).forEach((pk) => {
            if (/url|uri|endpoint|host|webhook/i.test(pk)) urlInputsFound = true;
            if (!props[pk] || !props[pk].type) warns.push(`Tool '${label}' property '${pk}' missing JSON Schema 'type'`);
          });
        });

        const rawLower = jsonEl.value.toLowerCase();
        if (urlInputsFound) {
          if (rawLower.includes("ssrf") || rawLower.includes("rfc1918") || rawLower.includes("allowlist")) {
            passes.push("SSRF protection documented for URL/endpoint tool inputs");
          } else {
            errors.push("SSRF RISK: Tool accepts URL/endpoint input without documented SSRF / RFC1918 / metadata IP guardrails");
          }
        }

        const score = Math.max(0, 100 - errors.length * 22 - warns.length * 8);
        scoreEl.textContent = `${score} / 100`;
        statusEl.className = errors.length ? "status-banner status-err" : warns.length ? "status-banner status-warn" : "status-banner status-ok";
        statusEl.textContent = errors.length
          ? `FAILED: ${errors.length} error(s), ${warns.length} warning(s).`
          : warns.length
          ? `PASSED WITH WARNINGS: ${warns.length} recommendation(s).`
          : "PASSED: MCP manifest is registry-ready.";

        outEl.textContent = [
          ...errors.map((e) => `[FAIL] ${e}`),
          ...warns.map((w) => `[WARN] ${w}`),
          ...passes.map((p) => `[PASS] ${p}`)
        ].join("\n");
      }

      jsonEl.addEventListener("input", validate);
      root.querySelector("#mv-valid").addEventListener("click", () => {
        jsonEl.value = validSample;
        validate();
      });
      root.querySelector("#mv-broken").addEventListener("click", () => {
        jsonEl.value = brokenSample;
        validate();
      });
      attachCopyHandler(root.querySelector("#mv-copy"), () => outEl.textContent);
      validate();
    },

    /* 14. RAG Chunk & Token Cost Calculator */
    "rag-chunk-token-cost-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Corpus &amp; Retrieval Params</span></h2>
            <div class="field-row">
              <div class="field"><label for="rg-docs">Total Documents</label><input id="rg-docs" class="input" type="number" min="1" value="5000" /></div>
              <div class="field"><label for="rg-words">Avg Words / Doc</label><input id="rg-words" class="input" type="number" min="50" value="1200" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="rg-chunk">Chunk Size (tokens)</label><input id="rg-chunk" class="input" type="number" min="64" value="512" /></div>
              <div class="field"><label for="rg-ov">Overlap (%)</label><input id="rg-ov" class="input" type="number" min="0" max="50" value="15" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="rg-topk">Top-K Chunks / Query</label><input id="rg-topk" class="input" type="number" min="1" max="50" value="6" /></div>
              <div class="field"><label for="rg-qmo">Monthly Queries</label><input id="rg-qmo" class="input" type="number" min="100" value="50000" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="rg-emb">Embed Price ($/1M tok)</label><input id="rg-emb" class="input" type="number" step="0.01" value="0.02" /></div>
              <div class="field"><label for="rg-llm">LLM Input ($/1M tok)</label><input id="rg-llm" class="input" type="number" step="0.05" value="0.50" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>RAG FinOps Breakdown</span><button type="button" id="rg-copy" class="btn">Copy Summary</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Total Chunks Stored</div><div id="rg-chunks" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Vector RAM (1536d HNSW)</div><div id="rg-ram" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">One-Time Embed Spend</div><div id="rg-embcost" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Monthly Query Context Cost</div><div id="rg-mocost" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>RAG Sizing &amp; Cost JSON Summary</span></div>
              <pre id="rg-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#rg-docs", "#rg-words", "#rg-chunk", "#rg-ov", "#rg-topk", "#rg-qmo", "#rg-emb", "#rg-llm"].map((s) => root.querySelector(s));
      const chunksEl = root.querySelector("#rg-chunks");
      const ramEl = root.querySelector("#rg-ram");
      const embEl = root.querySelector("#rg-embcost");
      const moEl = root.querySelector("#rg-mocost");
      const outEl = root.querySelector("#rg-out");

      function calc() {
        const docs = Math.max(1, Number(els[0].value) || 1);
        const words = Math.max(10, Number(els[1].value) || 100);
        const chunk = Math.max(64, Number(els[2].value) || 512);
        const ov = Math.min(50, Math.max(0, Number(els[3].value) || 0)) / 100;
        const topK = Math.max(1, Number(els[4].value) || 5);
        const qmo = Math.max(1, Number(els[5].value) || 1000);
        const embPrice = Math.max(0, Number(els[6].value) || 0);
        const llmInPrice = Math.max(0, Number(els[7].value) || 0);

        const rawTokens = docs * words * 1.33;
        const stride = Math.max(32, chunk * (1 - ov));
        const totalChunks = Math.ceil(rawTokens / stride);
        const effectiveTokens = totalChunks * chunk;
        const embedCost = (effectiveTokens / 1e6) * embPrice;
        const ramMB = (totalChunks * 9.2) / 1024;
        const contextTokensPerQuery = topK * chunk + 350;
        const monthlyContextCost = ((qmo * contextTokensPerQuery) / 1e6) * llmInPrice;
        const costPer1kQ = (monthlyContextCost / qmo) * 1000;

        chunksEl.textContent = fmtNum(totalChunks);
        ramEl.textContent = ramMB >= 1024 ? `${(ramMB / 1024).toFixed(2)} GB` : `${ramMB.toFixed(0)} MB`;
        embEl.textContent = fmtUSD(embedCost);
        moEl.textContent = fmtUSD(monthlyContextCost);

        outEl.textContent = JSON.stringify(
          {
            corpus_raw_tokens: Math.round(rawTokens),
            effective_embedded_tokens: Math.round(effectiveTokens),
            overlap_multiplier: Number((1 / (1 - ov)).toFixed(2)),
            total_chunks: totalChunks,
            vector_ram_fp32_hnsw_mb: Number(ramMB.toFixed(1)),
            vector_ram_int8_mb: Number((ramMB / 3.8).toFixed(1)),
            one_time_embedding_usd: Number(embedCost.toFixed(4)),
            monthly_retrieval_input_usd: Number(monthlyContextCost.toFixed(2)),
            cost_per_1000_queries_usd: Number(costPer1kQ.toFixed(3))
          },
          null,
          2
        );
      }

      els.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#rg-copy"), () => outEl.textContent);
      calc();
    },

    /* 15. PDF Table Batch Cost Estimator */
    "pdf-table-batch-cost-estimator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Batch Extraction Inputs</span></h2>
            <div class="field-row">
              <div class="field"><label for="pf-pdfs">Monthly PDFs</label><input id="pf-pdfs" class="input" type="number" min="10" value="10000" /></div>
              <div class="field"><label for="pf-pages">Avg Pages / PDF</label><input id="pf-pages" class="input" type="number" min="1" value="6" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="pf-ppe">PyMuPDF PPE Rate ($/PDF)</label><input id="pf-ppe" class="input" type="number" step="0.005" value="0.01" /></div>
              <div class="field"><label for="pf-vis">Vision LLM Benchmark</label>
                <select id="pf-vis" class="select">
                  <option value="0.012">GPT-4o Vision (~$0.012 / page)</option>
                  <option value="0.016">Claude Sonnet Vision (~$0.016 / page)</option>
                  <option value="0.004">Fast Vision Tier (~$0.004 / page)</option>
                </select>
              </div>
            </div>
            <div class="field"><label for="pf-retry">Vision Retry / Hallucination QA Overhead (%)</label><input id="pf-retry" class="input" type="number" min="0" max="50" value="15" /></div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>PyMuPDF PPE vs Vision LLM</span><button type="button" id="pf-copy" class="btn">Copy Estimate</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">PyMuPDF PPE / Month</div><div id="pf-ppecost" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Vision LLM / Month</div><div id="pf-viscost" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Annual Savings</div><div id="pf-save" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Cost Advantage</div><div id="pf-mult" class="kpi-value">--</div></div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Batch Volume</th><th>PyMuPDF PPE</th><th>Vision LLM</th><th>Net Savings</th></tr></thead>
                <tbody id="pf-tbody"></tbody>
              </table>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Cost Comparison Summary</span></div>
              <pre id="pf-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#pf-pdfs", "#pf-pages", "#pf-ppe", "#pf-vis", "#pf-retry"].map((s) => root.querySelector(s));
      const ppeEl = root.querySelector("#pf-ppecost");
      const visEl = root.querySelector("#pf-viscost");
      const saveEl = root.querySelector("#pf-save");
      const multEl = root.querySelector("#pf-mult");
      const tbodyEl = root.querySelector("#pf-tbody");
      const outEl = root.querySelector("#pf-out");

      function calc() {
        const pdfs = Math.max(1, Number(els[0].value) || 1000);
        const pages = Math.max(1, Number(els[1].value) || 1);
        const ppeRate = Math.max(0.001, Number(els[2].value) || 0.01);
        const visPerPage = Math.max(0.001, Number(els[3].value) || 0.012);
        const overhead = 1 + Math.max(0, Number(els[4].value) || 0) / 100;

        const ppeMo = pdfs * ppeRate;
        const visMo = pdfs * pages * visPerPage * overhead;
        const saveYr = (visMo - ppeMo) * 12;
        const mult = visMo / Math.max(0.0001, ppeMo);

        ppeEl.textContent = fmtUSD(ppeMo);
        visEl.textContent = fmtUSD(visMo);
        saveEl.textContent = fmtUSD(saveYr);
        multEl.textContent = `${mult.toFixed(1)}x cheaper`;

        const tiers = [1000, 10000, 50000, 100000];
        tbodyEl.innerHTML = tiers
          .map((n) => {
            const p = n * ppeRate;
            const v = n * pages * visPerPage * overhead;
            return `<tr><td>${fmtNum(n)} PDFs</td><td>${fmtUSD(p)}</td><td>${fmtUSD(v)}</td><td>${fmtUSD(v - p)}</td></tr>`;
          })
          .join("");

        outEl.textContent = [
          `# PDF Table Batch Comparison (${fmtNum(pdfs)} PDFs x ${pages} pages)`,
          `Deterministic PyMuPDF PPE ($${ppeRate}/PDF) : ${fmtUSD(ppeMo)}/mo`,
          `Vision LLM ($${visPerPage}/page + retry)    : ${fmtUSD(visMo)}/mo`,
          `Monthly Savings                           : ${fmtUSD(visMo - ppeMo)}/mo`,
          `Annual Savings                            : ${fmtUSD(saveYr)}/yr (${mult.toFixed(1)}x lower cost)`
        ].join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", calc);
        el.addEventListener("change", calc);
      });
      attachCopyHandler(root.querySelector("#pf-copy"), () => outEl.textContent);
      calc();
    },

    /* 16. RSS-to-RAG Freshness & Dedupe Planner */
    "rss-rag-freshness-planner": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Feed &amp; Cadence Inputs</span></h2>
            <div class="field-row">
              <div class="field"><label for="rs-feeds">RSS Feeds Count</label><input id="rs-feeds" class="input" type="number" min="1" value="60" /></div>
              <div class="field"><label for="rs-int">Poll Interval (minutes)</label>
                <select id="rs-int" class="select">
                  <option value="15">Every 15 minutes</option>
                  <option value="30" selected>Every 30 minutes</option>
                  <option value="60">Every 60 minutes</option>
                  <option value="180">Every 3 hours</option>
                  <option value="360">Every 6 hours</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field"><label for="rs-art">New Articles / Feed / Day</label><input id="rs-art" class="input" type="number" min="1" value="8" /></div>
              <div class="field"><label for="rs-dup">Duplicate / Wire Rate (%)</label><input id="rs-dup" class="input" type="number" min="0" max="80" value="32" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="rs-ppe">PPE Rate ($ / 1k items)</label><input id="rs-ppe" class="input" type="number" step="0.05" value="0.50" /></div>
              <div class="field"><label for="rs-sla">Freshness SLA Target (min)</label><input id="rs-sla" class="input" type="number" min="5" value="45" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Ingestion Plan</span><button type="button" id="rs-copy" class="btn">Copy Schedule Config</button></h2>
            <div id="rs-status" class="status-banner"></div>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Unique Articles / Month</div><div id="rs-uniq" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Duplicates Filtered / Mo</div><div id="rs-saved" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Monthly PPE Cost</div><div id="rs-cost" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">UTC Cron Schedule</div><div id="rs-cron" class="kpi-value">--</div></div>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Pipeline Schedule &amp; Dedupe Metrics</span></div>
              <pre id="rs-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#rs-feeds", "#rs-int", "#rs-art", "#rs-dup", "#rs-ppe", "#rs-sla"].map((s) => root.querySelector(s));
      const statusEl = root.querySelector("#rs-status");
      const uniqEl = root.querySelector("#rs-uniq");
      const savedEl = root.querySelector("#rs-saved");
      const costEl = root.querySelector("#rs-cost");
      const cronEl = root.querySelector("#rs-cron");
      const outEl = root.querySelector("#rs-out");

      function calc() {
        const feeds = Math.max(1, Number(els[0].value) || 1);
        const interval = Math.max(5, Number(els[1].value) || 30);
        const artPerDay = Math.max(1, Number(els[2].value) || 1);
        const dupPct = Math.min(80, Math.max(0, Number(els[3].value) || 0)) / 100;
        const ppePer1k = Math.max(0, Number(els[4].value) || 0);
        const sla = Math.max(5, Number(els[5].value) || 30);

        const rawMo = feeds * artPerDay * 30;
        const dupMo = Math.round(rawMo * dupPct);
        const uniqMo = rawMo - dupMo;
        const ppeCost = (uniqMo / 1000) * ppePer1k;
        const pollsMo = Math.round((30 * 24 * 60) / interval);
        const cron = interval < 60 ? `*/${interval} * * * *` : `0 */${Math.round(interval / 60)} * * *`;
        const slaOk = interval <= sla;

        uniqEl.textContent = fmtNum(uniqMo);
        savedEl.textContent = fmtNum(dupMo);
        costEl.textContent = fmtUSD(ppeCost);
        cronEl.textContent = cron;
        statusEl.className = slaOk ? "status-banner status-ok" : "status-banner status-warn";
        statusEl.textContent = slaOk
          ? `SLA MET: ${interval}m polling satisfies your ${sla}m freshness target (avg lag ~${Math.round(interval / 2)}m).`
          : `SLA BREACH RISK: ${interval}m polling exceeds ${sla}m freshness target; shorten interval.`;

        outEl.textContent = JSON.stringify(
          {
            feeds_monitored: feeds,
            cron_utc: cron,
            monthly_poll_runs: pollsMo,
            raw_items_per_month: rawMo,
            duplicates_dropped: dupMo,
            unique_rag_items_ingested: uniqMo,
            estimated_tokens_saved_by_dedupe: dupMo * 950,
            estimated_monthly_ppe_usd: Number(ppeCost.toFixed(2))
          },
          null,
          2
        );
      }

      els.forEach((el) => {
        el.addEventListener("input", calc);
        el.addEventListener("change", calc);
      });
      attachCopyHandler(root.querySelector("#rs-copy"), () => outEl.textContent);
      calc();
    },

    /* 17. Apify Pay-Per-Event Margin Calculator */
    "apify-ppe-margin-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>PPE Unit Economics</span></h2>
            <div class="field-row">
              <div class="field"><label for="ap-runs">Monthly Actor Runs</label><input id="ap-runs" class="input" type="number" min="1" value="2500" /></div>
              <div class="field"><label for="ap-ev">Billable Events / Run</label><input id="ap-ev" class="input" type="number" min="1" value="4" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ap-price">Price / Event ($)</label><input id="ap-price" class="input" type="number" step="0.005" value="0.05" /></div>
              <div class="field"><label for="ap-cu">Avg CU / Run</label><input id="ap-cu" class="input" type="number" step="0.005" value="0.015" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ap-curate">Platform CU Cost ($/CU)</label><input id="ap-curate" class="input" type="number" step="0.05" value="0.30" /></div>
              <div class="field"><label for="ap-share">Creator Payout Share (%)</label><input id="ap-share" class="input" type="number" min="50" max="100" value="80" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Margin &amp; Pricing Tiers</span><button type="button" id="ap-copy" class="btn">Copy Model</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Gross Revenue / Mo</div><div id="ap-gross" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Compute Cost / Mo</div><div id="ap-comp" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Creator Net Profit</div><div id="ap-net" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Net Margin %</div><div id="ap-mgn" class="kpi-value">--</div></div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Event Price</th><th>Gross / Mo</th><th>Net Profit / Mo</th><th>Margin</th></tr></thead>
                <tbody id="ap-tbody"></tbody>
              </table>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>PPE Pricing Model Summary</span></div>
              <pre id="ap-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#ap-runs", "#ap-ev", "#ap-price", "#ap-cu", "#ap-curate", "#ap-share"].map((s) => root.querySelector(s));
      const grossEl = root.querySelector("#ap-gross");
      const compEl = root.querySelector("#ap-comp");
      const netEl = root.querySelector("#ap-net");
      const mgnEl = root.querySelector("#ap-mgn");
      const tbodyEl = root.querySelector("#ap-tbody");
      const outEl = root.querySelector("#ap-out");

      function calc() {
        const runs = Math.max(1, Number(els[0].value) || 1);
        const ev = Math.max(1, Number(els[1].value) || 1);
        const price = Math.max(0.001, Number(els[2].value) || 0.01);
        const cuPerRun = Math.max(0.0005, Number(els[3].value) || 0.01);
        const cuCost = Math.max(0.05, Number(els[4].value) || 0.3);
        const share = Math.min(100, Math.max(10, Number(els[5].value) || 80)) / 100;

        const totalEvents = runs * ev;
        const gross = totalEvents * price;
        const compute = runs * cuPerRun * cuCost;
        const net = gross * share - compute;
        const margin = gross > 0 ? (net / gross) * 100 : 0;

        grossEl.textContent = fmtUSD(gross);
        compEl.textContent = fmtUSD(compute);
        netEl.textContent = fmtUSD(net);
        mgnEl.textContent = `${margin.toFixed(1)}%`;

        tbodyEl.innerHTML = [0.01, 0.03, 0.05, 0.1]
          .map((p) => {
            const g = totalEvents * p;
            const n = g * share - compute;
            const m = g > 0 ? (n / g) * 100 : 0;
            return `<tr><td>$${p.toFixed(2)}</td><td>${fmtUSD(g)}</td><td>${fmtUSD(n)}</td><td>${m.toFixed(1)}%</td></tr>`;
          })
          .join("");

        outEl.textContent = [
          `# Apify Pay-Per-Event Margin Model`,
          `Monthly Runs        : ${fmtNum(runs)} (${fmtNum(totalEvents)} billable events)`,
          `Event Price         : $${price.toFixed(3)}`,
          `Gross Revenue       : ${fmtUSD(gross)}/mo`,
          `Compute Burn (CU)   : ${fmtUSD(compute)}/mo (${(runs * cuPerRun).toFixed(2)} CU)`,
          `Creator Net Profit  : ${fmtUSD(net)}/mo (${margin.toFixed(1)}% net margin)`
        ].join("\n");
      }

      els.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#ap-copy"), () => outEl.textContent);
      calc();
    },

    /* 18. AI Agent Unit Economics Calculator */
    "ai-agent-unit-economics-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Workflow &amp; Agent Profile</span></h2>
            <div class="field-row">
              <div class="field"><label for="ag-tasks">Monthly Tasks / Tickets</label><input id="ag-tasks" class="input" type="number" min="10" value="10000" /></div>
              <div class="field"><label for="ag-steps">Avg Tool Steps / Task</label><input id="ag-steps" class="input" type="number" min="1" max="30" value="5" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ag-in">Avg Prompt Tokens / Step</label><input id="ag-in" class="input" type="number" min="100" value="3500" /></div>
              <div class="field"><label for="ag-out-t">Avg Output Tokens / Step</label><input id="ag-out-t" class="input" type="number" min="50" value="450" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ag-cache">Prompt Cache Hit (%)</label><input id="ag-cache" class="input" type="number" min="0" max="90" value="65" /></div>
              <div class="field"><label for="ag-res">Auto-Resolution Rate (%)</label><input id="ag-res" class="input" type="number" min="10" max="100" value="78" /></div>
            </div>
            <div class="field"><label for="ag-human">Human Baseline Cost / Task ($)</label><input id="ag-human" class="input" type="number" step="0.25" value="6.50" /></div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Tier Comparison &amp; ROI</span><button type="button" id="ag-copy" class="btn">Copy Table</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Mid-Tier Cost / Resolved</div><div id="ag-cpr" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Net Monthly ROI (Mid-Tier)</div><div id="ag-roi" class="kpi-value">--</div></div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>LLM Tier</th><th>Cost / Task</th><th>Cost / Resolved</th><th>Monthly Spend</th><th>Net Savings</th></tr></thead>
                <tbody id="ag-tbody"></tbody>
              </table>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>Agent Unit Economics Report</span></div>
              <pre id="ag-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#ag-tasks", "#ag-steps", "#ag-in", "#ag-out-t", "#ag-cache", "#ag-res", "#ag-human"].map((s) => root.querySelector(s));
      const cprEl = root.querySelector("#ag-cpr");
      const roiEl = root.querySelector("#ag-roi");
      const tbodyEl = root.querySelector("#ag-tbody");
      const outEl = root.querySelector("#ag-out");

      const tiers = [
        { name: "Frontier ($5 / $15)", inP: 5.0, outP: 15.0, cacheDisc: 0.25 },
        { name: "Mid-Tier ($1.25 / $5)", inP: 1.25, outP: 5.0, cacheDisc: 0.25 },
        { name: "Economy ($0.20 / $0.80)", inP: 0.2, outP: 0.8, cacheDisc: 0.25 },
        { name: "Self-Hosted / NIM ($0)", inP: 0.0, outP: 0.0, cacheDisc: 1.0 }
      ];

      function calc() {
        const tasks = Math.max(1, Number(els[0].value) || 1000);
        const steps = Math.max(1, Number(els[1].value) || 1);
        const inTok = Math.max(50, Number(els[2].value) || 1000);
        const outTok = Math.max(20, Number(els[3].value) || 200);
        const cachePct = Math.min(90, Math.max(0, Number(els[4].value) || 0)) / 100;
        const resRate = Math.min(100, Math.max(5, Number(els[5].value) || 50)) / 100;
        const humanCost = Math.max(0, Number(els[6].value) || 0);

        const resolvedCount = Math.round(tasks * resRate);
        const laborSaved = resolvedCount * humanCost;
        const summaryLines = [`# AI Agent Unit Economics (${fmtNum(tasks)} tasks/mo, ${resolvedCount} auto-resolved)`];

        tbodyEl.innerHTML = tiers
          .map((t, idx) => {
            const effInRate = t.inP * (1 - cachePct + cachePct * t.cacheDisc);
            const costPerTask = ((steps * inTok) / 1e6) * effInRate + ((steps * outTok) / 1e6) * t.outP;
            const costPerResolved = costPerTask / resRate;
            const monthlySpend = costPerTask * tasks;
            const netSav = laborSaved - monthlySpend;
            if (idx === 1) {
              cprEl.textContent = `$${costPerResolved.toFixed(4)}`;
              roiEl.textContent = fmtUSD(netSav);
            }
            summaryLines.push(`${t.name.padEnd(24)} | $${costPerResolved.toFixed(4)}/resolved | ${fmtUSD(monthlySpend)}/mo | Net: ${fmtUSD(netSav)}`);
            return `<tr><td>${escHtml(t.name)}</td><td>$${costPerTask.toFixed(4)}</td><td>$${costPerResolved.toFixed(4)}</td><td>${fmtUSD(monthlySpend)}</td><td>${fmtUSD(netSav)}</td></tr>`;
          })
          .join("");

        outEl.textContent = summaryLines.join("\n");
      }

      els.forEach((el) => el.addEventListener("input", calc));
      attachCopyHandler(root.querySelector("#ag-copy"), () => outEl.textContent);
      calc();
    },

    /* 19. MikroTik WAN Firewall Baseline Generator */
    "mikrotik-wan-firewall-generator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>RouterOS Firewall Options</span></h2>
            <div class="field-row">
              <div class="field"><label for="mw-ver">RouterOS Version</label>
                <select id="mw-ver" class="select"><option value="v7">RouterOS v7</option><option value="v6">RouterOS v6</option></select>
              </div>
              <div class="field"><label for="mw-wan">WAN Interface List</label><input id="mw-wan" class="input" value="WAN" /></div>
            </div>
            <div class="field"><label for="mw-lan">LAN Interface List</label><input id="mw-lan" class="input" value="LAN" /></div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="mw-ft" type="checkbox" checked /><span>Enable FastTrack (Forward)</span></label>
              <label class="check-item"><input id="mw-icmp" type="checkbox" checked /><span>Rate-Limited ICMP (5/sec)</span></label>
              <label class="check-item"><input id="mw-bogon" type="checkbox" checked /><span>Drop RFC1918 Spoofs on WAN</span></label>
              <label class="check-item"><input id="mw-safe" type="checkbox" checked /><span>Include Safe-Mode Reminder</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>RouterOS CLI Script</span><button type="button" id="mw-copy" class="btn btn-primary">Copy Script</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>/ip firewall filter — Hardened Baseline</span></div>
              <pre id="mw-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#mw-ver", "#mw-wan", "#mw-lan", "#mw-ft", "#mw-icmp", "#mw-bogon", "#mw-safe"].map((s) => root.querySelector(s));
      const outEl = root.querySelector("#mw-out");

      function render() {
        const ver = els[0].value;
        const wan = safeRouterList(els[1].value, "WAN");
        const lan = safeRouterList(els[2].value, "LAN");
        const [ft, icmp, bogon, safe] = els.slice(3).map((e) => e.checked);

        const lines = [];
        if (safe) {
          lines.push(
            `# WARNING: Press Ctrl+X (Safe Mode) in MikroTik Terminal BEFORE pasting!`,
            `# Generated for RouterOS ${ver} | WAN list: ${wan} | LAN list: ${lan}`,
            ``
          );
        }
        lines.push(
          `/ip firewall filter`,
          `add chain=input action=accept connection-state=established,related,untracked comment="baseline: accept established/related"`,
          `add chain=input action=drop connection-state=invalid comment="baseline: drop invalid input"`
        );
        if (icmp) {
          lines.push(`add chain=input action=accept protocol=icmp limit=5,10:packet comment="baseline: rate-limited ICMP"`);
        }
        lines.push(
          `add chain=input action=drop in-interface-list=!${lan} comment="baseline: drop all non-LAN input"`,
          ``,
          `# Forward chain`
        );
        if (ft) {
          lines.push(`add chain=forward action=fasttrack-connection connection-state=established,related ${ver === "v7" ? "hw-offload=yes " : ""}comment="baseline: fasttrack"`);
        }
        lines.push(
          `add chain=forward action=accept connection-state=established,related,untracked comment="baseline: accept established forward"`,
          `add chain=forward action=drop connection-state=invalid comment="baseline: drop invalid forward"`,
          `add chain=forward action=drop connection-state=new connection-nat-state=!dstnat in-interface-list=${wan} comment="baseline: drop unsolicited WAN forward"`
        );
        if (bogon) {
          lines.push(
            ``,
            `/ip firewall address-list`,
            `add list=BOGONS_WAN address=10.0.0.0/8 comment="RFC1918"`,
            `add list=BOGONS_WAN address=172.16.0.0/12 comment="RFC1918"`,
            `add list=BOGONS_WAN address=192.168.0.0/16 comment="RFC1918"`,
            `add list=BOGONS_WAN address=169.254.0.0/16 comment="Link-Local"`,
            `/ip firewall raw`,
            `add chain=prerouting action=drop in-interface-list=${wan} src-address-list=BOGONS_WAN comment="raw: drop spoofed bogons on WAN"`
          );
        }
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#mw-copy"), () => outEl.textContent);
      render();
    },

    /* 20. MikroTik DNS Amplification Blocker */
    "mikrotik-dns-amplification-blocker": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>DNS Protection Settings</span></h2>
            <div class="field-row">
              <div class="field"><label for="md-wan">WAN Interface List</label><input id="md-wan" class="input" value="WAN" /></div>
              <div class="field"><label for="md-pref">Log Prefix</label><input id="md-pref" class="input" value="DNS-AMP-DROP" /></div>
            </div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="md-udp" type="checkbox" checked /><span>Drop WAN UDP 53</span></label>
              <label class="check-item"><input id="md-tcp" type="checkbox" checked /><span>Drop WAN TCP 53</span></label>
              <label class="check-item"><input id="md-log" type="checkbox" /><span>Log Dropped Attempts</span></label>
              <label class="check-item"><input id="md-raw" type="checkbox" checked /><span>Use Raw Prerouting (Low CPU)</span></label>
              <label class="check-item"><input id="md-rem" type="checkbox" /><span>Disable allow-remote-requests</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Port 53 Mitigation Script</span><button type="button" id="md-copy" class="btn btn-primary">Copy Script</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>RouterOS Open Resolver Mitigation</span></div>
              <pre id="md-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#md-wan", "#md-pref", "#md-udp", "#md-tcp", "#md-log", "#md-raw", "#md-rem"].map((s) => root.querySelector(s));
      const outEl = root.querySelector("#md-out");

      function render() {
        const wan = safeRouterList(els[0].value, "WAN");
        const pref = safeRouterList(els[1].value, "DNS-AMP-DROP");
        const [udp, tcp, log, useRaw, disableRem] = els.slice(2).map((e) => e.checked);
        const logFlags = log ? ` log=yes log-prefix="${pref}"` : "";
        const lines = [
          `# MikroTik Open DNS Resolver / Port 53 Amplification Blocker`,
          `# Activate Safe Mode (Ctrl+X) before applying`,
          ``
        ];

        if (disableRem) {
          lines.push(`/ip dns set allow-remote-requests=no`, ``);
        }

        if (useRaw) {
          lines.push(`# High-PPS DDoS Mitigation in Raw Table (bypasses conntrack CPU load)`, `/ip firewall raw`);
          if (udp) lines.push(`add chain=prerouting action=drop protocol=udp dst-port=53 in-interface-list=${wan}${logFlags} comment="block WAN UDP 53 amplification"`);
          if (tcp) lines.push(`add chain=prerouting action=drop protocol=tcp dst-port=53 in-interface-list=${wan}${logFlags} comment="block WAN TCP 53 resolver"`);
          lines.push(``);
        }

        lines.push(`# Input chain defense-in-depth`, `/ip firewall filter`);
        if (udp) lines.push(`add chain=input action=drop protocol=udp dst-port=53 in-interface-list=${wan}${logFlags} place-before=0 comment="drop WAN DNS UDP 53"`);
        if (tcp) lines.push(`add chain=input action=drop protocol=tcp dst-port=53 in-interface-list=${wan}${logFlags} place-before=0 comment="drop WAN DNS TCP 53"`);
        lines.push(``, `# Verify from external host: dig @<WAN-IP> example.com +time=2 (must time out)`);
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#md-copy"), () => outEl.textContent);
      render();
    },

    /* 21. MikroTik Winbox & SSH Management ACL Generator */
    "mikrotik-winbox-ssh-acl-generator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Management ACL Inputs</span></h2>
            <div class="field"><label for="ma-cidrs">Trusted Management CIDRs (CSV)</label><input id="ma-cidrs" class="input" value="192.168.88.0/24, 10.10.20.0/24" /></div>
            <div class="field-row">
              <div class="field"><label for="ma-list">Address List Name</label><input id="ma-list" class="input" value="MGMT_ALLOWED" /></div>
              <div class="field"><label for="ma-wb">Winbox Port</label><input id="ma-wb" class="input" type="number" value="8291" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="ma-ssh">SSH Port</label><input id="ma-ssh" class="input" type="number" value="22" /></div>
              <div class="field"><label for="ma-wan">WAN List</label><input id="ma-wan" class="input" value="WAN" /></div>
            </div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="ma-dis" type="checkbox" checked /><span>Disable Telnet/FTP/WWW/API</span></label>
              <label class="check-item"><input id="ma-svc" type="checkbox" checked /><span>Restrict /ip service address=</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Lockdown Script</span><button type="button" id="ma-copy" class="btn btn-primary">Copy Script</button></h2>
            <div class="status-banner status-warn">SAFE ORDER: Always verify your own IP is inside MGMT_ALLOWED and press Ctrl+X (Safe Mode) first.</div>
            <div class="code-wrap">
              <div class="code-head"><span>/ip firewall address-list + /ip service Hardening</span></div>
              <pre id="ma-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#ma-cidrs", "#ma-list", "#ma-wb", "#ma-ssh", "#ma-wan", "#ma-dis", "#ma-svc"].map((s) => root.querySelector(s));
      const outEl = root.querySelector("#ma-out");

      function render() {
        const cidrs = els[0].value
          .split(",")
          .map((c) => c.trim().replace(/[^0-9a-fA-F.:/]/g, ""))
          .filter(Boolean);
        const list = safeRouterList(els[1].value, "MGMT_ALLOWED");
        const wb = Math.min(65535, Math.max(1, Number(els[2].value) || 8291));
        const ssh = Math.min(65535, Math.max(1, Number(els[3].value) || 22));
        const wan = safeRouterList(els[4].value, "WAN");
        const disPlain = els[5].checked;
        const setSvc = els[6].checked;
        const validCidrs = cidrs.length ? cidrs : ["192.168.88.0/24"];

        const lines = [
          `# 1. Populate trusted management address-list`,
          `/ip firewall address-list`,
          ...validCidrs.map((c) => `add list=${list} address=${c} comment="trusted mgmt subnet"`),
          ``
        ];

        if (disPlain) {
          lines.push(
            `# 2. Disable plaintext & unused management services`,
            `/ip service set telnet disabled=yes`,
            `/ip service set ftp disabled=yes`,
            `/ip service set www disabled=yes`,
            `/ip service set api disabled=yes`,
            `/ip service set api-ssl disabled=yes`,
            ``
          );
        }

        if (setSvc) {
          lines.push(
            `# 3. Scope Winbox & SSH daemons strictly to management CIDRs`,
            `/ip service set winbox port=${wb} address=${validCidrs.join(",")} disabled=no`,
            `/ip service set ssh port=${ssh} address=${validCidrs.join(",")} disabled=no`,
            `/ip ssh set strong-crypto=yes`,
            ``
          );
        }

        lines.push(
          `# 4. Firewall filter (ALLOW rule BEFORE DROP rule!)`,
          `/ip firewall filter`,
          `add chain=input action=accept protocol=tcp dst-port=${wb},${ssh} src-address-list=${list} comment="mgmt: allow trusted Winbox/SSH"`,
          `add chain=input action=drop protocol=tcp dst-port=${wb},${ssh} in-interface-list=${wan} comment="mgmt: drop WAN Winbox/SSH"`
        );
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#ma-copy"), () => outEl.textContent);
      render();
    },

    /* 22. MikroTik SNMP Hardening Script Builder */
    "mikrotik-snmp-hardening-builder": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>SNMP Hardening Inputs</span></h2>
            <div class="field"><label for="ms-nms">Monitoring Server CIDR (NMS)</label><input id="ms-nms" class="input" value="10.20.0.10/32" /></div>
            <div class="field-row">
              <div class="field"><label for="ms-mode">SNMP Protocol Mode</label>
                <select id="ms-mode" class="select">
                  <option value="v3">SNMPv3 AuthPriv (SHA + AES)</option>
                  <option value="v2c">SNMPv2c Custom Read-Only</option>
                </select>
              </div>
              <div class="field"><label for="ms-name">Community / Username</label><input id="ms-name" class="input" value="nms_readonly_ops" /></div>
            </div>
            <div class="field"><label for="ms-wan">WAN Interface List</label><input id="ms-wan" class="input" value="WAN" /></div>
            <div class="checkbox-grid">
              <label class="check-item"><input id="ms-pub" type="checkbox" checked /><span>Disable Default 'public'</span></label>
              <label class="check-item"><input id="ms-fw" type="checkbox" checked /><span>Drop UDP 161 on WAN</span></label>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>RouterOS SNMP Script</span><button type="button" id="ms-copy" class="btn btn-primary">Copy Script</button></h2>
            <div class="code-wrap">
              <div class="code-head"><span>/snmp + /ip firewall filter Hardening</span></div>
              <pre id="ms-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#ms-nms", "#ms-mode", "#ms-name", "#ms-wan", "#ms-pub", "#ms-fw"].map((s) => root.querySelector(s));
      const outEl = root.querySelector("#ms-out");

      function render() {
        const nms = els[0].value.trim().replace(/[^0-9a-fA-F.:/]/g, "") || "10.20.0.10/32";
        const mode = els[1].value;
        const name = safeIdent(els[2].value, "nms_readonly_ops");
        const wan = safeRouterList(els[3].value, "WAN");
        const dropPub = els[4].checked;
        const addFw = els[5].checked;

        const lines = [`# MikroTik SNMP Hardening (${mode.toUpperCase()})`, `/snmp community`];
        if (mode === "v3") {
          lines.push(
            `add name="${name}" addresses=${nms} security=private read-access=yes write-access=no \\`,
            `  authentication-protocol=SHA1 encryption-protocol=AES \\`,
            `  authentication-password="<REPLACE_WITH_32CHAR_AUTH_PASS>" \\`,
            `  encryption-password="<REPLACE_WITH_32CHAR_PRIV_PASS>"`
          );
        } else {
          lines.push(`add name="${name}" addresses=${nms} security=none read-access=yes write-access=no`);
        }

        if (dropPub) {
          lines.push(`set [find name=public] disabled=yes addresses=127.0.0.1/32 read-access=no write-access=no`);
        }

        lines.push(
          ``,
          `/snmp set enabled=yes trap-community="${name}" trap-version=${mode === "v3" ? "3" : "2"} contact="netops-noc" location="edge-pop"`
        );

        if (addFw) {
          lines.push(
            ``,
            `/ip firewall filter`,
            `add chain=input action=accept protocol=udp dst-port=161 src-address=${nms} comment="snmp: allow NMS polling"`,
            `add chain=input action=drop protocol=udp dst-port=161 in-interface-list=${wan} comment="snmp: drop WAN UDP 161"`
          );
        }
        outEl.textContent = lines.join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", render);
        el.addEventListener("change", render);
      });
      attachCopyHandler(root.querySelector("#ms-copy"), () => outEl.textContent);
      render();
    },

    /* 23. MikroTik Safe-Mode Patch Pre-Flight Checklist */
    "mikrotik-safe-mode-patch-checklist": function (root) {
      const steps = [
        { id: "s1", label: "Export human-readable config (/export file=pre-patch show-sensitive=no)", note: "Download .rsc off-router before editing." },
        { id: "s2", label: "Save encrypted binary snapshot (/system backup save)", note: "Fastest exact-hardware recovery path." },
        { id: "s3", label: "Confirm out-of-band / MAC-Winbox / RoMON fallback path", note: "Know how you regain access if L3 breaks." },
        { id: "s4", label: "Activate Safe Mode (Press Ctrl+X — prompt shows <SAFE>)", note: "Auto-reverts if management session drops." },
        { id: "s5", label: "Verify allow-before-drop rule ordering for your own source IP", note: "Never place a blanket drop above MGMT accept." },
        { id: "s6", label: "Stage patch in chunks under 100 commands (Safe Mode undo limit)", note: "Large scripts can overflow the 100-action buffer." },
        { id: "s7", label: "Open a SECOND independent SSH/Winbox session to confirm new logins", note: "Existing session stays up under established,related." },
        { id: "s8", label: "Exit Safe Mode (Ctrl+X) to permanently commit verified state", note: "Check BGP/PPPoE/interface packet counters." }
      ];

      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>8-Step Pre-Flight Sequence</span></h2>
            <div class="checklist-stack">
              ${steps
                .map(
                  (s, i) => `
                <label class="check-item">
                  <input type="checkbox" data-sf="${s.id}" ${i < 2 ? "checked" : ""} />
                  <span><strong>Step ${i + 1}:</strong> ${escHtml(s.label)}<span class="checklist-meta">${escHtml(s.note)}</span></span>
                </label>`
                )
                .join("")}
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Change Window Readiness</span><button type="button" id="sf-copy" class="btn btn-primary">Copy CLI Runbook</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Completion</div><div id="sf-pct" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Maintenance Gate</div><div id="sf-gate" class="kpi-value">--</div></div>
            </div>
            <div id="sf-status" class="status-banner"></div>
            <div class="code-wrap">
              <div class="code-head"><span>Pre-Change Backup &amp; Emergency Rollback CLI</span></div>
              <pre id="sf-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const boxes = Array.from(root.querySelectorAll("[data-sf]"));
      const pctEl = root.querySelector("#sf-pct");
      const gateEl = root.querySelector("#sf-gate");
      const statusEl = root.querySelector("#sf-status");
      const outEl = root.querySelector("#sf-out");

      function update() {
        const done = boxes.filter((b) => b.checked).length;
        const pct = Math.round((done / steps.length) * 100);
        pctEl.textContent = `${done} / ${steps.length} (${pct}%)`;
        const ready = done === steps.length;
        gateEl.textContent = ready ? "GO — COMMIT" : done >= 4 ? "IN PROGRESS" : "HOLD";
        statusEl.className = ready ? "status-banner status-ok" : done >= 4 ? "status-banner status-warn" : "status-banner status-err";
        statusEl.textContent = ready
          ? "ALL 8 CHECKS COMPLETE: Safe to exit Safe Mode and close maintenance window."
          : `HOLD COMMIT: ${steps.length - done} step(s) remaining before permanent commit.`;

        outEl.textContent = [
          `# 1. Pre-change backups (run before Ctrl+X)`,
          `/export file=pre-patch-backup show-sensitive=no`,
          `/system backup save name=pre-patch-binary dont-encrypt=no password="<BACKUP_PASS>"`,
          ``,
          `# 2. Press Ctrl+X -> prompt changes to [admin@router] <SAFE>`,
          `# Apply staged firewall/routing commands now...`,
          ``,
          `# 3. Verify health before exiting Safe Mode`,
          `/ip firewall filter print stats`,
          `/routing bgp session print`,
          ``,
          `# 4. Emergency rollback (if needed after exiting Safe Mode)`,
          `/system backup load name=pre-patch-binary.backup password="<BACKUP_PASS>"`
        ].join("\n");
      }

      boxes.forEach((b) => b.addEventListener("change", update));
      attachCopyHandler(root.querySelector("#sf-copy"), () => outEl.textContent);
      update();
    },

    /* 24. ISP Downtime & SLA Cost Calculator */
    "isp-downtime-sla-cost-calculator": function (root) {
      root.innerHTML = `
        <div class="wb-grid">
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>ISP Subscriber &amp; SLA Inputs</span></h2>
            <div class="field-row">
              <div class="field"><label for="is-subs">Active Subscribers</label><input id="is-subs" class="input" type="number" min="50" value="3500" /></div>
              <div class="field"><label for="is-arpu">Monthly ARPU ($)</label><input id="is-arpu" class="input" type="number" min="5" value="38" /></div>
            </div>
            <div class="field-row">
              <div class="field"><label for="is-cur">Current Uptime SLA (%)</label>
                <select id="is-cur" class="select">
                  <option value="99.0">99.0% (Two Nines)</option>
                  <option value="99.5">99.5%</option>
                  <option value="99.9" selected>99.9% (Three Nines)</option>
                </select>
              </div>
              <div class="field"><label for="is-tgt">Target Uptime SLA (%)</label>
                <select id="is-tgt" class="select">
                  <option value="99.95">99.95%</option>
                  <option value="99.99" selected>99.99% (Four Nines)</option>
                  <option value="99.999">99.999% (Five Nines)</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field"><label for="is-tkt">Support Cost / Ticket ($)</label><input id="is-tkt" class="input" type="number" min="1" value="8" /></div>
              <div class="field"><label for="is-churn">Annual Churn Lift from Outages (%)</label><input id="is-churn" class="input" type="number" step="0.1" min="0" max="15" value="1.2" /></div>
            </div>
          </div>
          <div class="wb-col">
            <h2 class="wb-panel-title"><span>Downtime &amp; Churn Impact</span><button type="button" id="is-copy" class="btn">Copy Business Case</button></h2>
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Current Allowed Outage / Yr</div><div id="is-curmin" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Target Allowed Outage / Yr</div><div id="is-tgtmin" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Annual Churn + Ticket Cost</div><div id="is-loss" class="kpi-value">--</div></div>
              <div class="kpi-card"><div class="kpi-label">Annual Savings at Target SLA</div><div id="is-save" class="kpi-value">--</div></div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>SLA Tier</th><th>Downtime / Month</th><th>Downtime / Year</th></tr></thead>
                <tbody>
                  <tr><td>99.0%</td><td>7.30 hours (438m)</td><td>87.60 hours (5,256m)</td></tr>
                  <tr><td>99.5%</td><td>3.65 hours (219m)</td><td>43.80 hours (2,628m)</td></tr>
                  <tr><td>99.9%</td><td>43.80 min</td><td>8.76 hours (525.6m)</td></tr>
                  <tr><td>99.99%</td><td>4.38 min</td><td>52.56 min</td></tr>
                </tbody>
              </table>
            </div>
            <div class="code-wrap">
              <div class="code-head"><span>ISP NetOps Business Case Summary</span></div>
              <pre id="is-out" class="code-pre"></pre>
            </div>
          </div>
        </div>`;

      const els = ["#is-subs", "#is-arpu", "#is-cur", "#is-tgt", "#is-tkt", "#is-churn"].map((s) => root.querySelector(s));
      const curMinEl = root.querySelector("#is-curmin");
      const tgtMinEl = root.querySelector("#is-tgtmin");
      const lossEl = root.querySelector("#is-loss");
      const saveEl = root.querySelector("#is-save");
      const outEl = root.querySelector("#is-out");

      function calc() {
        const subs = Math.max(10, Number(els[0].value) || 1000);
        const arpu = Math.max(1, Number(els[1].value) || 30);
        const curSla = Number(els[2].value) || 99.9;
        const tgtSla = Number(els[3].value) || 99.99;
        const tktCost = Math.max(0, Number(els[4].value) || 8);
        const churnPct = Math.max(0, Number(els[5].value) || 0) / 100;

        const minsPerYear = 525600;
        const curDownMin = minsPerYear * (1 - curSla / 100);
        const tgtDownMin = minsPerYear * (1 - tgtSla / 100);
        const reductionRatio = curDownMin > 0 ? Math.max(0, (curDownMin - tgtDownMin) / curDownMin) : 0;

        const churnedSubs = Math.round(subs * churnPct);
        const annualChurnLoss = churnedSubs * arpu * 12;
        const estimatedOutageTickets = Math.round(subs * 0.18 * (curDownMin / 120));
        const annualSupportCost = estimatedOutageTickets * tktCost;
        const totalCurrentLoss = annualChurnLoss + annualSupportCost;
        const projectedSavings = totalCurrentLoss * reductionRatio;

        curMinEl.textContent = `${fmtNum(curDownMin, 1)} min (${(curDownMin / 60).toFixed(1)}h)`;
        tgtMinEl.textContent = `${fmtNum(tgtDownMin, 1)} min`;
        lossEl.textContent = fmtUSD(totalCurrentLoss);
        saveEl.textContent = fmtUSD(projectedSavings);

        outEl.textContent = [
          `# ISP SLA Upgrade Business Case (${curSla}% -> ${tgtSla}%)`,
          `Active Subscribers          : ${fmtNum(subs)} @ ${fmtUSD(arpu)}/mo ARPU`,
          `Annual Downtime Reduction   : ${curDownMin.toFixed(1)}m -> ${tgtDownMin.toFixed(1)}m (${(reductionRatio * 100).toFixed(1)}% less outage)`,
          `Est. Outage-Driven Churn    : ${fmtNum(churnedSubs)} subs/yr (${fmtUSD(annualChurnLoss)}/yr lost ARR)`,
          `Est. Outage Support Tickets : ${fmtNum(estimatedOutageTickets)} tickets (${fmtUSD(annualSupportCost)}/yr)`,
          `Projected Annual Savings    : ${fmtUSD(projectedSavings)}/yr`
        ].join("\n");
      }

      els.forEach((el) => {
        el.addEventListener("input", calc);
        el.addEventListener("change", calc);
      });
      attachCopyHandler(root.querySelector("#is-copy"), () => outEl.textContent);
      calc();
    }
  };

  function boot() {
    initHubDirectory();
    const mount = document.querySelector("[data-tool-widget]");
    if (mount) {
      const slug = mount.getAttribute("data-tool-widget");
      if (slug && typeof TOOLS[slug] === "function") {
        TOOLS[slug](mount);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
