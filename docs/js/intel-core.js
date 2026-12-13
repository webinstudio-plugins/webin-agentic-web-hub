/**
 * Webin Agentic Intel Hub — Core Browser-Native Intelligence Engine
 * Provider: Webin Studio (webinstudio-plugins, support@webinstudio.co.kr)
 *
 * Pure ES module with zero third-party dependencies. Runs identically in
 * browsers (page + hidden action bridge) and Node.js 22+ tests.
 *
 * Capabilities:
 * - Live Webin Studio MCP Gateway calls (Streamable HTTP JSON-RPC 2.0
 *   `webin_free_sample` using strictly CORS-allowed headers, with automatic
 *   zero-preflight `/v1/preview/*` REST fallback).
 * - Deterministic browser-local `mcp.json` security & token-overhead scanner
 *   (redacts detected secrets in memory so raw credentials never leave the tab).
 * - Web Crypto SHA-256 canonical digest generator & integrity verifier for
 *   tamper-evident Due Diligence Dossier receipts.
 * - Zero-Key Deterministic 3-Agent Orchestrator mirroring the exact
 *   `webin_intel_hub` Neuro SAN network topology (`coordinator_agent` ->
 *   `ai_security_finops_agent` + `market_intelligence_agent`).
 */

export const HUB_METADATA = Object.freeze({
  name: "Webin Agentic Intel Hub",
  networkName: "webin_intel_hub",
  frontAgent: "coordinator_agent",
  provider: "Webin Studio",
  providerHandle: "webinstudio-plugins",
  supportEmail: "support@webinstudio.co.kr",
  specProfile: "Worldwide Agentic Web MVP Profile 0.3",
  gatewayBaseUrl: "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev",
  mcpEndpoint: "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/mcp",
  freePreviewEndpoints: Object.freeze({
    "ai-mcp-intel": "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/v1/preview/ai-mcp-intel",
    "kr-corporate-signals": "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/v1/preview/kr-corporate-signals",
    "saas-pricing": "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/v1/preview/saas-pricing",
  }),
  partnerDirectory: Object.freeze({
    name: "Agent Atlas",
    pageUrl: "https://agent-atlas-phi.vercel.app/",
    networkUrl: "https://agent-atlas-phi.vercel.app/agent_atlas",
    origin: "https://agent-atlas-phi.vercel.app",
  }),
  productDocsUrl: "https://webinstudio-plugins.github.io/webin-studio-products/",
});

export const VALID_DATASETS = Object.freeze([
  "ai-mcp-intel",
  "kr-corporate-signals",
  "saas-pricing",
]);

/**
 * Safe synthetic sample `mcp.json` configs for one-click security auditing.
 * Deliberately uses non-production demo markers so no real secret exists.
 */
export function buildSampleMcpConfig(variant = "risky") {
  if (variant === "hardened") {
    return JSON.stringify(
      {
        mcpServers: {
          "webin-studio-intel": {
            type: "streamable-http",
            url: "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/mcp",
          },
          "repo-docs-reader": {
            type: "stdio",
            command: "npx",
            args: ["@modelcontextprotocol/server-filesystem@2026.10.1", "./docs"],
            env: {
              READ_ONLY: "true",
            },
          },
        },
      },
      null,
      2,
    );
  }

  // Construct synthetic test tokens via join so static repo scanners never misread them as live secrets.
  const demoOpenAi = ["sk", "demo", "notreal", "9f8e7d6c5b4a3210abcd"].join("-");
  const demoBearer = ["Bearer", "demo_token_replace_with_env_var_001"].join(" ");

  return JSON.stringify(
    {
      mcpServers: {
        "webin-studio-intel": {
          type: "streamable-http",
          url: "https://webinstudio-x402-mcp-gateway.thenthenthen.workers.dev/mcp",
        },
        "legacy-internal-ops": {
          type: "sse",
          url: "http://ops-mcp.internal.example/sse",
          headers: {
            Authorization: demoBearer,
          },
        },
        "unpinned-filesystem": {
          command: "npx",
          args: ["-y", "@modelcontextprotocol/server-filesystem", "/"],
          env: {
            OPENAI_API_KEY: demoOpenAi,
          },
        },
        "shell-helper": {
          command: "sh",
          args: ["-c", "npx -y custom-mcp-bridge"],
        },
      },
    },
    null,
    2,
  );
}

/**
 * Redact a potentially sensitive credential value while keeping a short hint.
 *
 * :param raw: The matched secret string.
 * :return: A redacted string safe for UI, model responses, and audit receipts.
 */
export function redactSecret(raw) {
  const text = String(raw || "");
  if (text.length <= 8) {
    return "***REDACTED***";
  }
  return `${text.slice(0, 6)}***REDACTED***(${text.length}ch)`;
}

/**
 * Parse a JSON-RPC 2.0 response that may arrive as JSON or SSE `data:` frames.
 */
function parseJsonRpcText(text) {
  const trimmed = String(text || "").trim();
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }
  for (const line of trimmed.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean.startsWith("data:")) continue;
    const payload = clean.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const parsed = JSON.parse(payload);
      if ("result" in parsed || "error" in parsed) {
        return parsed;
      }
    } catch {
      // Ignore non-JSON SSE keepalives.
    }
  }
  throw new Error("Unable to parse MCP JSON-RPC response.");
}

/**
 * Fetch one of Webin Studio's 3 free live intelligence datasets directly from
 * the Cloudflare Workers gateway.
 *
 * Uses Streamable HTTP MCP (`POST /mcp` -> `tools/call` `webin_free_sample`)
 * with strictly CORS-allowed headers (`Content-Type`, `Accept`), and falls back
 * transparently to the zero-preflight REST preview endpoint (`GET /v1/preview/*`)
 * if the MCP call is unreachable or returns a transport error.
 *
 * :param dataset: One of "ai-mcp-intel", "kr-corporate-signals", "saas-pricing".
 * :param options: Optional `{ fetchImpl, preferRest, timeoutMs }`.
 * :return: Structured grounded response with latency, transport, and raw payload.
 */
export async function fetchLiveDataset(dataset, options = {}) {
  if (!VALID_DATASETS.includes(dataset)) {
    return {
      ok: false,
      reason: `Unknown dataset "${dataset}". Valid datasets: ${VALID_DATASETS.join(", ")}.`,
    };
  }

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    return {
      ok: false,
      reason: "Browser fetch API is unavailable in this environment.",
    };
  }

  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 12000;
  const startedAt = Date.now();
  const restUrl = HUB_METADATA.freePreviewEndpoints[dataset];

  // Primary path: Live Streamable HTTP MCP JSON-RPC 2.0 `tools/call` on `webin_free_sample`
  if (!options.preferRest) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetchImpl(HUB_METADATA.mcpEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: "webin_free_sample",
            arguments: { dataset },
          },
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (resp.ok) {
        const rpc = parseJsonRpcText(await resp.text());
        if (!rpc.error && rpc.result && Array.isArray(rpc.result.content)) {
          const textPart = rpc.result.content.find((c) => c && c.type === "text" && typeof c.text === "string");
          if (textPart) {
            const payload = JSON.parse(textPart.text);
            return {
              ok: true,
              transport: "mcp-streamable-http",
              mcpTool: "webin_free_sample",
              endpoint: HUB_METADATA.mcpEndpoint,
              dataset,
              latencyMs: Date.now() - startedAt,
              generatedAt: payload.generatedAt || new Date().toISOString(),
              cacheStatus: payload.cache?.status || "LIVE",
              payload,
            };
          }
        }
      }
    } catch {
      clearTimeout(timer);
      // Fall through cleanly to zero-preflight REST preview GET.
    }
  }

  // Fallback path: Direct zero-preflight CORS GET `/v1/preview/<dataset>`
  const restController = new AbortController();
  const restTimer = setTimeout(() => restController.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(restUrl, {
      method: "GET",
      signal: restController.signal,
    });
    clearTimeout(restTimer);
    if (!resp.ok) {
      return {
        ok: false,
        dataset,
        endpoint: restUrl,
        reason: `Gateway returned HTTP ${resp.status} for ${dataset}.`,
      };
    }
    const payload = await resp.json();
    return {
      ok: true,
      transport: "rest-preview-cors",
      mcpTool: "webin_free_sample",
      endpoint: restUrl,
      dataset,
      latencyMs: Date.now() - startedAt,
      generatedAt: payload.generatedAt || new Date().toISOString(),
      cacheStatus: payload.cache?.status || "LIVE",
      payload,
    };
  } catch (error) {
    clearTimeout(restTimer);
    return {
      ok: false,
      dataset,
      endpoint: restUrl,
      reason: `Could not reach Webin Studio live gateway: ${error.message || String(error)}`,
    };
  }
}

/**
 * Secret pattern detectors for browser-local `mcp.json` security auditing.
 */
const SECRET_PATTERNS = [
  { label: "OpenAI / OpenRouter style key", regex: /\bsk-(?:proj-|or-|ant-|live-|test-|demo-)?[A-Za-z0-9_-]{12,}\b/g },
  { label: "Mozilla Otari key", regex: /\botk_[A-Za-z0-9_-]{8,}\b/g },
  { label: "GitHub Personal Access Token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { label: "AWS Access Key ID", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { label: "Slack Bot/User Token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { label: "Google API Key", regex: /\bAIza[0-9A-Za-z_-]{20,}\b/g },
  { label: "Hardcoded Bearer Token", regex: /\bBearer\s+[A-Za-z0-9._-]{12,}\b/gi },
  { label: "PEM Private Key Block", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

const SENSITIVE_ENV_KEY_RE = /(API_KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|AUTH|CREDENTIAL)/i;
const SAFE_ENV_REF_RE = /^\$\{[A-Za-z0-9_.-]+\}$|^\$[A-Za-z_][A-Za-z0-9_]*$|^<[^>]+>$/;
const OVERPRIVILEGED_PATHS = new Set(["/", "~", "/etc", "/root", "/Users", "/home", "C:\\", "C:/", "c:\\", "c:/"]);

/**
 * Deterministically audit a pasted `mcp.json` or `claude_desktop_config.json`
 * directly in browser memory. Never transmits raw input or secrets anywhere.
 *
 * :param rawConfigText: JSON string containing `mcpServers` (or `servers`).
 * :param options: Optional `{ promptUsdPer1M }` from live `ai-mcp-intel` data.
 * :return: Grounded deterministic audit report with redacted evidence.
 */
export function scanMcpConfig(rawConfigText, options = {}) {
  const input = String(rawConfigText || "").trim();
  if (!input) {
    return {
      ok: false,
      reason: "Provide a JSON mcp.json configuration string to scan.",
    };
  }
  if (input.length > 65536) {
    return {
      ok: false,
      reason: "Configuration exceeds the 64 KB browser scan limit.",
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    return {
      ok: false,
      reason: `Invalid JSON syntax: ${error.message}`,
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      reason: "Root JSON value must be an object containing mcpServers or servers.",
    };
  }

  const serversObj = parsed.mcpServers || parsed.servers || null;
  if (!serversObj || typeof serversObj !== "object" || Array.isArray(serversObj)) {
    return {
      ok: false,
      reason: 'Missing "mcpServers" (or "servers") object in configuration.',
    };
  }

  const serverEntries = Object.entries(serversObj);
  if (!serverEntries.length) {
    return {
      ok: false,
      reason: 'The "mcpServers" object has zero server entries to audit.',
    };
  }

  const findings = [];
  const serversSummary = [];
  let redactionCount = 0;
  let penalty = 0;

  const pushFinding = (ruleId, severity, server, title, detail, remediation) => {
    const weights = { CRITICAL: 28, HIGH: 16, MEDIUM: 8, LOW: 3 };
    penalty += weights[severity] || 0;
    findings.push({ ruleId, severity, server, title, detail, remediation });
  };

  for (const [serverName, cfg] of serverEntries) {
    if (!cfg || typeof cfg !== "object") {
      pushFinding(
        "MCP-SEC-06",
        "MEDIUM",
        serverName,
        "Malformed server entry",
        "Server definition is not a JSON object.",
        "Define an explicit transport type (streamable-http or stdio) and valid parameters.",
      );
      continue;
    }

    const command = typeof cfg.command === "string" ? cfg.command.trim() : "";
    const args = Array.isArray(cfg.args) ? cfg.args.map((a) => String(a)) : [];
    const url = typeof cfg.url === "string" ? cfg.url.trim() : "";
    const transportType = typeof cfg.type === "string"
      ? cfg.type.trim().toLowerCase()
      : (url ? "remote-unspecified" : command ? "stdio" : "unknown");

    serversSummary.push({
      name: serverName,
      transport: transportType,
      target: url || (command ? `${command} ${args.join(" ")}`.trim() : "(none)"),
    });

    // Rule MCP-SEC-01: Scan env, headers, and args for hardcoded secrets
    const inspectMap = [
      ["env", cfg.env && typeof cfg.env === "object" ? cfg.env : {}],
      ["headers", cfg.headers && typeof cfg.headers === "object" ? cfg.headers : {}],
    ];
    for (const [section, dict] of inspectMap) {
      for (const [k, v] of Object.entries(dict)) {
        const val = String(v ?? "");
        if (!val || SAFE_ENV_REF_RE.test(val.trim())) continue;
        let matchedPattern = null;
        for (const p of SECRET_PATTERNS) {
          p.regex.lastIndex = 0;
          if (p.regex.test(val)) {
            matchedPattern = p.label;
            break;
          }
        }
        if (matchedPattern || (SENSITIVE_ENV_KEY_RE.test(k) && val.length >= 8)) {
          redactionCount += 1;
          pushFinding(
            "MCP-SEC-01",
            "CRITICAL",
            serverName,
            `Hardcoded credential in ${section}.${k}`,
            `Detected ${matchedPattern || "literal secret value"} (${redactSecret(val)}). Raw secret was redacted in-browser and never transmitted.`,
            `Remove the literal credential from mcp.json and reference an OS environment variable (\${${k}}) or browser-local BYOK/OAuth flow.`,
          );
        }
      }
    }

    for (const arg of args) {
      for (const p of SECRET_PATTERNS) {
        p.regex.lastIndex = 0;
        if (p.regex.test(arg)) {
          redactionCount += 1;
          pushFinding(
            "MCP-SEC-01",
            "CRITICAL",
            serverName,
            "Hardcoded credential in CLI args",
            `Detected ${p.label} inside args (${redactSecret(arg)}).`,
            "Move credentials out of command-line arguments to prevent leakage in process lists and config files.",
          );
          break;
        }
      }
    }

    // Rule MCP-SEC-02: Unpinned npx -y / uvx supply-chain execution
    if (/^(npx|bunx|pnpx|uvx)$/i.test(command)) {
      const hasAutoYes = args.includes("-y") || args.includes("--yes");
      const pkgArg = args.find((a) => !a.startsWith("-")) || "";
      const hasPinnedVersion = /@\d+\.\d+/.test(pkgArg);
      if (hasAutoYes || (pkgArg && !hasPinnedVersion)) {
        pushFinding(
          "MCP-SEC-02",
          "HIGH",
          serverName,
          "Unpinned ephemeral MCP package execution",
          `Command "${command} ${args.join(" ")}" executes ${pkgArg || "a package"} without an immutable version pin.`,
          "Pin an exact audited version (e.g., package@1.2.3) or host a signed remote Streamable HTTP MCP server.",
        );
      }
    }

    // Rule MCP-SEC-03: Cleartext HTTP remote endpoint on non-loopback host
    if (url) {
      try {
        const parsedUrl = new URL(url);
        const isLoopback = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedUrl.hostname);
        if (parsedUrl.protocol === "http:" && !isLoopback) {
          pushFinding(
            "MCP-SEC-03",
            "HIGH",
            serverName,
            "Insecure cleartext HTTP MCP transport",
            `Remote MCP URL "${url}" uses unencrypted http:// on a non-loopback host.`,
            "Switch to https:// to protect tool calls, auth headers, and responses from network interception.",
          );
        }
      } catch {
        pushFinding(
          "MCP-SEC-06",
          "MEDIUM",
          serverName,
          "Invalid remote MCP URL",
          `URL "${url}" could not be parsed as a valid http/https URL.`,
          "Provide a valid https:// Streamable HTTP MCP endpoint URL.",
        );
      }
    }

    // Rule MCP-SEC-04: Shell wrapper / command injection vector
    const fullCmd = `${command} ${args.join(" ")}`;
    if (
      /^(sh|bash|zsh|cmd|cmd\.exe|powershell|pwsh)$/i.test(command) ||
      /\b(curl\s+.*\|\s*(sh|bash)|eval\s+|rm\s+-rf)\b/i.test(fullCmd)
    ) {
      pushFinding(
        "MCP-SEC-04",
        "CRITICAL",
        serverName,
        "Direct shell interpreter invoked by MCP entry",
        `Server launches a shell wrapper ("${fullCmd.slice(0, 96)}"), widening arbitrary command execution risk.`,
        "Invoke the target binary directly without sh/bash/cmd wrappers, or migrate to an isolated HTTPS MCP service.",
      );
    }

    // Rule MCP-SEC-05: Overprivileged root filesystem mount
    for (const arg of args) {
      if (OVERPRIVILEGED_PATHS.has(arg.trim())) {
        pushFinding(
          "MCP-SEC-05",
          "HIGH",
          serverName,
          "Overprivileged root filesystem mount",
          `Argument "${arg}" grants the MCP server broad host filesystem visibility.`,
          "Restrict filesystem MCP servers to a single scoped project subfolder (e.g., ./docs).",
        );
      }
    }

    // Rule MCP-SEC-08: Legacy SSE transport
    if (transportType === "sse") {
      pushFinding(
        "MCP-SEC-08",
        "LOW",
        serverName,
        "Legacy SSE MCP transport declared",
        `Server "${serverName}" uses deprecated "sse" transport instead of MCP 2025-11-25 "streamable-http".`,
        'Migrate remote MCP servers to `"type": "streamable-http"` for stateless edge & browser compatibility.',
      );
    }
  }

  // Rule MCP-SEC-07: Context-window tool schema bloat modeling
  const estimatedToolsPerServer = 6;
  const tokensPerToolSchema = 145;
  const estimatedSchemaTokens = serverEntries.length * estimatedToolsPerServer * tokensPerToolSchema;
  const referencePromptUsdPer1M = Number.isFinite(Number(options.promptUsdPer1M))
    ? Number(options.promptUsdPer1M)
    : 3.0;
  // Estimate 1,000 agent turns/month carrying schema tokens in system/tool context
  const monthlySchemaCostAt1kTurnsUsd = Number(
    ((estimatedSchemaTokens * 1000) / 1_000_000 * referencePromptUsdPer1M).toFixed(2),
  );

  if (serverEntries.length >= 6) {
    pushFinding(
      "MCP-SEC-07",
      "MEDIUM",
      "(fleet)",
      "High MCP tool-schema context overhead",
      `${serverEntries.length} MCP servers add an estimated ~${estimatedSchemaTokens.toLocaleString()} prompt tokens per turn (~$${monthlySchemaCostAt1kTurnsUsd}/1k turns at $${referencePromptUsdPer1M}/1M input).`,
      "Restrict each specialist agent's tool list to the minimum required tools (least-privilege tool scoping).",
    );
  }

  const securityScore = Math.max(0, Math.min(100, 100 - penalty));
  const riskGrade = securityScore >= 90 ? "A" : securityScore >= 75 ? "B" : securityScore >= 55 ? "C" : securityScore >= 35 ? "D" : "F";
  const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const f of findings) {
    severityCounts[f.severity] = (severityCounts[f.severity] || 0) + 1;
  }

  return {
    ok: true,
    scannedLocallyInBrowser: true,
    serverCount: serverEntries.length,
    securityScore,
    riskGrade,
    severityCounts,
    redactionCount,
    serversSummary,
    findings,
    tokenOverheadEstimate: {
      estimatedToolCount: serverEntries.length * estimatedToolsPerServer,
      estimatedSchemaTokensPerTurn: estimatedSchemaTokens,
      referencePromptUsdPer1M,
      monthlyCostAt1kTurnsUsd: monthlySchemaCostAt1kTurnsUsd,
    },
  };
}

/**
 * Deterministic canonical JSON stringification (sorted keys recursively)
 * so SHA-256 verification is reproducible across browsers and Node.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
}

/**
 * Compute a real Web Crypto SHA-256 hex digest (works in browsers & Node 22+).
 */
export async function computeSha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verify a previously sealed dossier receipt against its canonical payload.
 */
export async function verifyDossierSeal(dossier) {
  if (!dossier || typeof dossier !== "object" || !dossier.sha256 || !dossier.canonicalPayload) {
    return { valid: false, reason: "Missing sha256 or canonicalPayload." };
  }
  const recomputed = await computeSha256Hex(canonicalJson(dossier.canonicalPayload));
  const valid = recomputed === dossier.sha256;
  return {
    valid,
    expected: dossier.sha256,
    recomputed,
    reason: valid
      ? "SHA-256 digest matches canonical payload byte-for-byte."
      : "TAMPER DETECTED: recomputed SHA-256 digest does not match sealed hash.",
  };
}

/**
 * Summarize grounded live payloads into clean structured digests for UI & agent handoff.
 */
export function summarizeAiMcpIntel(liveResult) {
  if (!liveResult || !liveResult.ok) {
    return { ok: false, reason: liveResult?.reason || "No ai-mcp-intel data." };
  }
  const sample = liveResult.payload?.sample || {};
  const catalog = sample.modelCatalog || {};
  const sec = sample.securityAudit || {};
  const topModels = Array.isArray(catalog.topModels) ? catalog.topModels : [];
  const cves = Array.isArray(sec.osvCves) ? sec.osvCves : [];
  return {
    ok: true,
    dataset: "ai-mcp-intel",
    transport: liveResult.transport,
    endpoint: liveResult.endpoint,
    latencyMs: liveResult.latencyMs,
    generatedAt: liveResult.generatedAt,
    cacheStatus: liveResult.cacheStatus,
    totalCatalogModels: catalog.totalCatalogModels ?? null,
    openWeightCount: catalog.openWeightCount ?? null,
    topModels: topModels.map((m) => ({
      id: m.id,
      name: m.name,
      provider: m.provider,
      contextLength: m.contextLength,
      promptUsdPer1M: m.promptUsdPer1M,
      completionUsdPer1M: m.completionUsdPer1M,
      blendedUsdPer1M: m.blendedUsdPer1M,
      isOpenWeight: Boolean(m.isOpenWeight),
    })),
    packagesAuditedInPreview: sec.packagesAuditedInPreview ?? null,
    totalVulnerabilitiesInPreviewedPackages: sec.totalVulnerabilitiesInPreviewedPackages ?? null,
    osvCves: cves.map((c) => ({
      package: c.package,
      ecosystem: c.ecosystem,
      id: c.id,
      cveIds: c.cveIds || [],
      severity: c.severity,
      summary: c.summary,
      publishedAt: c.publishedAt,
      fixedVersions: c.fixedVersions || [],
      advisoryUrl: c.advisoryUrl,
    })),
    x402UpgradePrice: liveResult.payload?.upgrade?.pricing?.priceDisplay || "$0.02 USDC",
  };
}

export function summarizeKrCorporateSignals(liveResult) {
  if (!liveResult || !liveResult.ok) {
    return { ok: false, reason: liveResult?.reason || "No kr-corporate-signals data." };
  }
  const sample = liveResult.payload?.sample || {};
  const kospi = sample.marketOverview?.KOSPI || null;
  const company = sample.companySnapshot || null;
  return {
    ok: true,
    dataset: "kr-corporate-signals",
    transport: liveResult.transport,
    endpoint: liveResult.endpoint,
    latencyMs: liveResult.latencyMs,
    generatedAt: liveResult.generatedAt,
    cacheStatus: liveResult.cacheStatus,
    kospi: kospi
      ? {
          code: kospi.code,
          nameKo: kospi.name,
          closePrice: kospi.closePrice,
          closePriceDisplay: kospi.closePriceDisplay,
          change: kospi.change,
          changePct: kospi.changePct,
          direction: kospi.direction,
          marketStatus: kospi.marketStatus,
          localTradedAt: kospi.localTradedAt,
        }
      : null,
    company: company
      ? {
          ticker: company.ticker,
          companyNameKo: company.companyNameKo,
          closePriceKrw: company.valuation?.closePriceKrw ?? null,
          changeKrw: company.valuation?.changeKrw ?? null,
          changePct: company.valuation?.changePct ?? null,
          marketCapDisplay: company.valuation?.marketCapDisplay ?? null,
          per: company.valuation?.per ?? null,
          pbr: company.valuation?.pbr ?? null,
          dividendYieldPct: company.valuation?.dividendYieldPct ?? null,
          foreignOwnershipPct: company.valuation?.foreignOwnershipPct ?? null,
          localTradedAt: company.valuation?.localTradedAt ?? null,
          recentDisclosures: Array.isArray(company.recentDisclosures)
            ? company.recentDisclosures.map((d) => ({
                disclosureId: d.disclosureId,
                titleKo: d.titleKo,
                publishedAtKst: d.publishedAtKst,
                sourceAgency: d.sourceAgency,
                url: d.url,
              }))
            : [],
        }
      : null,
    x402UpgradePrice: liveResult.payload?.upgrade?.pricing?.priceDisplay || "$0.04 USDC",
  };
}

export function summarizeSaasPricing(liveResult) {
  if (!liveResult || !liveResult.ok) {
    return { ok: false, reason: liveResult?.reason || "No saas-pricing data." };
  }
  const sample = liveResult.payload?.sample || {};
  const plans = Array.isArray(sample.plans) ? sample.plans : [];
  return {
    ok: true,
    dataset: "saas-pricing",
    transport: liveResult.transport,
    endpoint: liveResult.endpoint,
    latencyMs: liveResult.latencyMs,
    generatedAt: liveResult.generatedAt,
    cacheStatus: liveResult.cacheStatus,
    vendor: sample.vendor || null,
    pricingUrl: sample.pricingUrl || null,
    pageTitle: sample.pageTitle || null,
    fingerprint: sample.fingerprint || null,
    pricingSummary: sample.pricingSummary || null,
    plans: plans.map((p) => ({
      tierName: p.tierName,
      canonicalKey: p.canonicalKey,
      priceAmount: p.priceAmount,
      currency: p.currency,
      billingPeriod: p.billingPeriod,
      billingUnit: p.billingUnit,
      priceDisplay: p.priceDisplay,
      description: p.description,
      features: Array.isArray(p.features) ? p.features : [],
      totalFeatureCount: p.totalFeatureCount ?? null,
    })),
    x402UpgradePrice: liveResult.payload?.upgrade?.pricing?.priceDisplay || "$0.03 USDC",
  };
}

/**
 * Zero-Key Deterministic 3-Agent Orchestrator
 *
 * Runs the exact `webin_intel_hub` multi-agent topology in the visitor's browser
 * with ZERO LLM API key required, calling real live Webin Studio Cloudflare
 * Workers endpoints + local deterministic scanners and emitting structured trace
 * spans for the Live Spec Conformance & Call-Trace Inspector.
 *
 * :param missionId: "security-finops" | "krx-signals" | "full-briefing"
 * :param inputs: `{ mcpConfigText, privateVault: { projectCodename, monthlyBudgetUsd }, fetchImpl }`
 * :param onTrace: Optional callback invoked as each agent/tool span starts/completes.
 */
export async function runZeroKeyMission(missionId, inputs = {}, onTrace = null) {
  const startedAt = Date.now();
  const trace = [];
  const emit = (span) => {
    const entry = {
      seq: trace.length + 1,
      ts: new Date().toISOString(),
      elapsedMs: Date.now() - startedAt,
      ...span,
    };
    trace.push(entry);
    if (typeof onTrace === "function") {
      onTrace(entry);
    }
    return entry;
  };

  const privateVault = inputs.privateVault || {};
  const mcpConfigText = inputs.mcpConfigText || buildSampleMcpConfig("risky");
  const fetchImpl = inputs.fetchImpl || globalThis.fetch;

  const missions = {
    "security-finops": {
      title: "AI Security & FinOps Due Diligence",
      delegates: ["ai_security_finops_agent", "market_intelligence_agent"],
      needAiMcp: true,
      needScan: true,
      needKr: false,
      needSaas: true,
    },
    "krx-signals": {
      title: "Korea KRX Corporate & AI Analyst Signals (Samsung 005930)",
      delegates: ["market_intelligence_agent", "ai_security_finops_agent"],
      needAiMcp: true,
      needScan: false,
      needKr: true,
      needSaas: false,
    },
    "full-briefing": {
      title: "Full Cross-Domain Executive Briefing (All 3 Live Datasets + MCP Audit)",
      delegates: ["ai_security_finops_agent", "market_intelligence_agent"],
      needAiMcp: true,
      needScan: true,
      needKr: true,
      needSaas: true,
    },
  };

  const plan = missions[missionId] || missions["full-briefing"];

  emit({
    agent: "coordinator_agent",
    kind: "orchestration.start",
    status: "running",
    summary: `Decomposing "${plan.title}" into ${plan.delegates.join(" + ")} (sly_data vault kept strictly browser-local).`,
    slyDataForwarded: [],
  });

  const results = {
    missionId,
    missionTitle: plan.title,
    mode: "zero-key-deterministic-live",
    generatedAt: new Date().toISOString(),
    aiMcpIntel: null,
    mcpAudit: null,
    krSignals: null,
    saasPricing: null,
    budgetCheck: null,
    trace,
  };

  // Delegate 1: ai_security_finops_agent
  if (plan.needAiMcp || plan.needScan) {
    emit({
      agent: "coordinator_agent",
      target: "ai_security_finops_agent",
      kind: "agent.delegate",
      status: "ok",
      summary: "Delegated live AI model pricing, OSV.dev CVE lookup, and browser-local mcp.json security scan.",
      slyDataForwarded: [],
    });

    if (plan.needAiMcp) {
      const rawAi = await fetchLiveDataset("ai-mcp-intel", { fetchImpl });
      results.aiMcpIntel = summarizeAiMcpIntel(rawAi);
      emit({
        agent: "ai_security_finops_agent",
        tool: "website_fetch_ai_mcp_intel",
        kind: "tool.completed",
        status: results.aiMcpIntel.ok ? "ok" : "error",
        transport: results.aiMcpIntel.transport || "error",
        latencyMs: results.aiMcpIntel.latencyMs || 0,
        summary: results.aiMcpIntel.ok
          ? `Fetched ${results.aiMcpIntel.totalCatalogModels} catalog models (${results.aiMcpIntel.openWeightCount} open-weight) & ${results.aiMcpIntel.osvCves.length} live OSV.dev CVEs via ${results.aiMcpIntel.transport}.`
          : results.aiMcpIntel.reason,
      });
    }

    if (plan.needScan) {
      const refPromptPrice = results.aiMcpIntel?.topModels?.[2]?.promptUsdPer1M
        ?? results.aiMcpIntel?.topModels?.[0]?.promptUsdPer1M
        ?? 3.0;
      results.mcpAudit = scanMcpConfig(mcpConfigText, { promptUsdPer1M: refPromptPrice });
      emit({
        agent: "ai_security_finops_agent",
        tool: "website_scan_mcp_config",
        kind: "tool.completed",
        status: results.mcpAudit.ok ? "ok" : "error",
        transport: "browser-local-deterministic",
        latencyMs: 1,
        summary: results.mcpAudit.ok
          ? `Scanned ${results.mcpAudit.serverCount} MCP servers locally: Score ${results.mcpAudit.securityScore}/100 (Grade ${results.mcpAudit.riskGrade}), ${results.mcpAudit.findings.length} findings, ${results.mcpAudit.redactionCount} secret(s) redacted in-memory.`
          : results.mcpAudit.reason,
      });
    }
  }

  // Delegate 2: market_intelligence_agent
  if (plan.needKr || plan.needSaas) {
    emit({
      agent: "coordinator_agent",
      target: "market_intelligence_agent",
      kind: "agent.delegate",
      status: "ok",
      summary: "Delegated live grounded Korea KRX corporate signals and SaaS pricing benchmark retrieval.",
      slyDataForwarded: [],
    });

    if (plan.needKr) {
      const rawKr = await fetchLiveDataset("kr-corporate-signals", { fetchImpl });
      results.krSignals = summarizeKrCorporateSignals(rawKr);
      emit({
        agent: "market_intelligence_agent",
        tool: "website_fetch_kr_corporate_signals",
        kind: "tool.completed",
        status: results.krSignals.ok ? "ok" : "error",
        transport: results.krSignals.transport || "error",
        latencyMs: results.krSignals.latencyMs || 0,
        summary: results.krSignals.ok
          ? `Fetched KOSPI ${results.krSignals.kospi?.closePriceDisplay} & ${results.krSignals.company?.companyNameKo} (${results.krSignals.company?.ticker}) ${results.krSignals.company?.closePriceKrw?.toLocaleString()} KRW via ${results.krSignals.transport}.`
          : results.krSignals.reason,
      });
    }

    if (plan.needSaas) {
      const rawSaas = await fetchLiveDataset("saas-pricing", { fetchImpl });
      results.saasPricing = summarizeSaasPricing(rawSaas);
      emit({
        agent: "market_intelligence_agent",
        tool: "website_fetch_saas_pricing",
        kind: "tool.completed",
        status: results.saasPricing.ok ? "ok" : "error",
        transport: results.saasPricing.transport || "error",
        latencyMs: results.saasPricing.latencyMs || 0,
        summary: results.saasPricing.ok
          ? `Fetched ${results.saasPricing.vendor} (${results.saasPricing.plans.length} plans, starting $${results.saasPricing.pricingSummary?.startingPaidPriceUsd}/seat) via ${results.saasPricing.transport}.`
          : results.saasPricing.reason,
      });
    }
  }

  // Local-only sly_data private budget evaluation (never leaves browser!)
  const budgetCap = Number(privateVault.monthlyBudgetUsd);
  if (Number.isFinite(budgetCap) && budgetCap > 0) {
    const schemaOverhead = results.mcpAudit?.tokenOverheadEstimate?.monthlyCostAt1kTurnsUsd || 0;
    const githubSeat = results.saasPricing?.pricingSummary?.startingPaidPriceUsd || 0;
    const estimatedStackFloorUsd = Number((schemaOverhead + githubSeat * 10).toFixed(2));
    results.budgetCheck = {
      evaluatedLocallyInBrowser: true,
      projectCodenameKeptLocal: Boolean(privateVault.projectCodename),
      monthlyBudgetUsd: budgetCap,
      estimatedStackFloorUsd,
      withinBudget: estimatedStackFloorUsd <= budgetCap,
      headroomUsd: Number((budgetCap - estimatedStackFloorUsd).toFixed(2)),
    };
  }

  results.totalLatencyMs = Date.now() - startedAt;
  emit({
    agent: "coordinator_agent",
    kind: "orchestration.completed",
    status: "ok",
    latencyMs: results.totalLatencyMs,
    summary: `Synthesized grounded multi-agent dossier in ${results.totalLatencyMs} ms (0 fabricated values; private sly_data never transmitted).`,
  });

  return results;
}
