# Devpost Submission — Webin Agentic Intel Hub

> **Project Name:** Webin Agentic Intel Hub  
> **Tagline:** Browser-native 3-agent Open Agentic Website (MVP 0.3) for live MCP security auditing, 450+ AI model FinOps & CVEs, bilingual Korea KRX signals, and SHA-256 dossier sealing — at $0 hosting & $0 server LLM cost.  
> **Team / Provider:** Webin Studio (`webinstudio-plugins`, `support@webinstudio.co.kr`)  
> **Live URL (GitHub Pages):** `https://webinstudio-plugins.github.io/webin-agentic-web-hub/`  
> **Network URL:** `https://webinstudio-plugins.github.io/webin-agentic-web-hub/webin_intel_hub`  
> **Source Repository:** `https://github.com/webinstudio-plugins/webin-agentic-web-hub`

---

## Inspiration

Engineering leaders, AI FinOps teams, and cross-border analysts constantly juggle three disconnected tabs when evaluating an AI + SaaS stack or Korean semiconductor supply-chain partner:
1. Checking whether local `mcp.json` configurations leak hardcoded API keys, run unpinned `npx -y` commands, or suffer from known MCP/AI SDK CVEs.
2. Tracking rapidly shifting pricing across 450+ frontier and open-weight AI models alongside live SaaS vendor plans.
3. Pulling grounded bilingual Korea KRX/KOSPI corporate signals (such as Samsung Electronics `005930` valuation and KOSCOM disclosures) without LLM hallucinations.

Traditional SaaS dashboards lock these workflows behind server-side accounts, recurring subscriptions, and centralized AI bills where users must paste private `mcp.json` files and internal budget caps onto someone else's server. The **Open Agentic Web (MVP Profile 0.3)** flips that architecture: the multi-agent network runs directly inside the visitor's browser as static HTML/CSS/JS/JSON, keeping secrets, BYOK keys, and private budgets strictly on the user's device.

---

## What It Does

**Webin Agentic Intel Hub** is a 100% spec-conformant, static Open Agentic Website hosted for `$0` on GitHub Pages where **three specialized Neuro SAN agents** collaborate in the browser:

1. **`coordinator_agent` (Frontman)** — Decomposes multi-domain due-diligence requests, delegates cleanly to specialist sub-agents, records structured notes in a shared workspace brief (`website_save_audit_note`), seals immutable Web Crypto SHA-256 Audit Dossiers behind an explicit human confirmation dialog (`website_seal_audit_dossier`), and queries **Agent Atlas** (`https://agent-atlas-phi.vercel.app/agent_atlas`) across origins after a visitor Consent Card.
2. **`ai_security_finops_agent`** — Runs a deterministic 8-rule browser-local `mcp.json` security & context-token-overhead auditor (`website_scan_mcp_config`) that redacts hardcoded credentials in memory before any finding leaves the function, paired with live Webin Studio Streamable HTTP MCP calls (`ai-mcp-intel`) returning 450+ AI model catalog metrics, live USD/1M token rates, and live OSV.dev advisories (`@modelcontextprotocol/sdk`, `langchain-core`).
3. **`market_intelligence_agent`** — Calls live Webin Studio MCP previews (`kr-corporate-signals` and `saas-pricing`) to return grounded bilingual Korea KRX/KOSPI signals (KOSPI close, Samsung Electronics `005930` KRW close, PER/PBR, dividend yield, foreign ownership, and KOSCOM disclosures) alongside live GitHub SaaS pricing tiers and SHA-256 page fingerprints — with zero fabricated numbers.

### Key Features for Judges & Visitors
- **Zero-Key Instant Live Demo Mode:** One click executes the real 3-agent delegation graph against our live Cloudflare Workers MCP gateway (`https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/mcp` + `/v1/preview/*`) with zero API key needed, lighting up the SVG topology and streaming every delegation span and latency measurement.
- **Pluggable BYOK 3-Agent Runtime:** Embeds the official Open Agentic Web browser runtime supporting **Mozilla Otari**, **OpenRouter**, **OpenAI**, **Anthropic**, and **Gemini** using visitor-owned keys in origin-scoped `localStorage`.
- **Deny-by-Default `sly_data` Vault & Tamper-Evident SHA-256 Ledger:** Internal project codenames and monthly budget caps stay strictly browser-local; sealed dossiers carry Web Crypto SHA-256 digests with built-in **Verify SHA-256** and **Simulate 1-Byte Tamper** buttons.
- **Callable by Any Peer Site:** Publishes `bridge/action-bridge.html` + `bridge/bridge-actions.js` exposing 5 public read-only intelligence actions (`callerOrigins: ["*"]`), plus `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `.well-known/agent-card.json` (A2A), and a built-in **Live Spec Conformance Inspector** running the runtime's own `validateNetwork()`.

---

## How We Built It

- **Canonical Neuro SAN Network:** Authored `docs/webin_intel_hub.hocon` and `docs/agent-manifest.json`, compiled and verified with zero errors and zero warnings using the official `cognizant-ai-labs/agentic-web` `build_network.mjs` script.
- **Official Browser Runtime:** Bundled `skills/agentify-website/runtime/` unchanged (Apache 2.0) for full MVP Profile 0.3 execution, CRUSE generative UI support, BYOK OAuth/PKCE (Otari & OpenRouter), consent cards, and `sly_data` filtering.
- **Browser-CORS Live MCP Integration:** Tested CORS preflight headers against our live Cloudflare Workers MCP gateway and built a clean Streamable HTTP JSON-RPC 2.0 `webin_free_sample` client using strictly CORS-allowed headers (`Content-Type`, `Accept`) with transparent zero-preflight `/v1/preview/*` REST fallback.
- **Zero-Dependency Security & Crypto:** Built the 8-rule `mcp.json` scanner, canonical JSON serializer, and Web Crypto `SHA-256` sealer in pure ES modules (`docs/js/intel-core.js`) with zero third-party `<script>` tags so visitor BYOK keys are never exposed to external scripts.

---

## Challenges We Ran Into

1. **Browser CORS Preflight vs. Custom MCP Headers:** During preflight testing against our live Streamable HTTP MCP gateway, we discovered that sending non-safelisted custom headers (`MCP-Protocol-Version`) triggers a CORS preflight rejection in browsers when the gateway only whitelists `Content-Type`, `Mcp-Session-Id`, and payment headers. Routing live MCP JSON-RPC calls cleanly through `site-actions.js` and `bridge/bridge-actions.js` with strictly CORS-permitted headers — plus automatic `/v1/preview/*` fallback — achieved 100% reliability in real browsers while keeping `runtime/` untouched.
2. **GitHub Pages Dot-Directory Stripping:** GitHub Pages' default Jekyll pipeline silently skips `.well-known/`, breaking discovery files. Adding `docs/.nojekyll` and asserting it in our automated test suite guarantees all `.well-known/*` manifests deploy cleanly.
3. **Keeping Prompt Context Lean Across 3 Agents:** Splitting `coordinator_agent`, `ai_security_finops_agent`, and `market_intelligence_agent` using per-agent toolbox action scoping (`website_*`) kept every agent's expanded instructions well within the 5,000-character runtime budget while maintaining strict least-privilege isolation.

---

## Accomplishments We're Proud Of

- **100% Official Spec Conformance:** Passes `build_network.mjs --check` (0 errors, 0 warnings), `check_partner.mjs` (callable by any cross-origin site), and our comprehensive `tests/verify_conformance.mjs` suite (including live end-to-end MCP calls and official `ActionRegistry` validation).
- **Immediate Value Without Friction:** Anyone — including judges without an LLM key handy — can trigger real 3-agent orchestration against live production intelligence feeds in under 2 seconds, inspect real OSV.dev CVEs and Samsung `005930` KRX data, audit their own `mcp.json` privately in-browser, and verify 1-byte SHA-256 tamper detection.
- **True `$0` Economics:** Zero server compute, zero database, zero publisher LLM bill — yet backed by real live production MCP telemetry.

---

## What We Learned

Building to MVP Profile 0.3 proves that multi-agent web software does not need a centralized server runtime. Combining declarative Neuro SAN JSON graphs, browser-local `sly_data` boundaries, read-only cross-origin action bridges, and CORS-enabled Streamable HTTP MCP endpoints unlocks composable, verifiable agent ecosystems on ordinary static hosting.

---

## What's Next

- Submit a pull request adding **Webin Agentic Intel Hub** to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md` and register on **NANDA Index** and **Agent Atlas**.
- Add optional client-side WebGPU inference (`WebLLM`) as a local BYOK router option for 100% air-gapped `mcp.json` audits.
- Add optional user-initiated x402 Base USDC wallet signing for teams that want to upgrade from the free live preview to uncapped multi-ticker KRX and 450+ model batch queries.

---

## Built With

`HTML5`, `CSS3`, `JavaScript (ES Modules)`, `Neuro SAN HOCON`, `Open Agentic Web (MVP 0.3)`, `Model Context Protocol (MCP)`, `Web Crypto API (SHA-256)`, `Cloudflare Workers`, `GitHub Pages`, `Mozilla Otari`, `OpenRouter`

---

## 90-Second Demo Video Script

- **0:00–0:15 — Problem & Architecture:** Open `Webin Agentic Intel Hub` on GitHub Pages. Point out the 3-agent topology (`coordinator_agent` -> `ai_security_finops_agent` + `market_intelligence_agent` + cross-origin peer `Agent Atlas`) running 100% statically at `$0` hosting and `$0` server LLM cost.
- **0:15–0:35 — Zero-Key Live 3-Agent Briefing:** Enter a local project codename and `$250` budget cap into the browser-local `sly_data` vault, then click **Run Full 3-Agent Briefing (Zero-Key Live)**. Show the topology nodes lighting up live and the Call Trace recording real Streamable HTTP MCP calls (`ai-mcp-intel`, `kr-corporate-signals`, `saas-pricing`) with `sly_dataForwarded: []`.
- **0:35–0:55 — Grounded Results & Browser-Local `mcp.json` Audit:** Scroll smoothly through the deterministic `mcp.json` audit (showing Grade `F`, hardcoded demo secret redacted locally in memory, unpinned `npx -y`, shell wrapper, and root `/` mount), live 466-model catalog pricing + live OSV.dev CVEs (`@modelcontextprotocol/sdk`, `langchain-core`), live bilingual Samsung Electronics `005930` / KOSPI signals + KOSCOM disclosures, and GitHub SaaS tiers. Click **Load Hardened Sample** to show score jumping to **Grade A (100/100)**.
- **0:55–1:12 — Immutable SHA-256 Sealing & Tamper Detection:** Click **Seal Immutable SHA-256 Dossier**, click **Verify SHA-256** (PASS), then click **Simulate 1-Byte Tamper** to show fail-closed tamper detection.
- **1:12–1:30 — Official BYOK Runtime & Live Spec Conformance Inspector:** Show the embedded official Open Agentic Web BYOK runtime (Otari / OpenRouter / OpenAI / Anthropic / Gemini) and scroll to the **Live Spec Conformance Inspector** showing `12 / 12 PASS` across `agent-manifest.json`, `webin_intel_hub.network.json`, `.well-known/*`, A2A Agent Card, and the cross-origin Action Bridge.
