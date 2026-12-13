/**
 * Automated Open Agentic Web (MVP Profile 0.3) Conformance & Live E2E Test Suite
 * Provider: Webin Studio (webinstudio-plugins)
 *
 * Run:
 *   node tests/verify_conformance.mjs
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT_DIR, "docs");

const results = [];

async function runCheck(suite, name, fn) {
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ suite, name, pass: true, ms: Date.now() - started, detail: detail || "OK" });
    console.log(`  [PASS] [${suite}] ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (error) {
    results.push({ suite, name, pass: false, ms: Date.now() - started, detail: error.message });
    console.error(`  [FAIL] [${suite}] ${name} — ${error.message}`);
  }
}

async function readJson(relPath) {
  const full = path.join(DOCS_DIR, relPath);
  return JSON.parse(await readFile(full, "utf8"));
}

async function walkFiles(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full)));
    } else {
      out.push(full);
    }
  }
  return out;
}

console.log("=== Webin Agentic Intel Hub — Open Agentic Web Conformance Suite ===\n");

// ---------------------------------------------------------------------------
// SUITE A: Required Static Files & GitHub Pages Discovery Layout
// ---------------------------------------------------------------------------
await runCheck("A:Files", "All required Open Agentic Web & GitHub Pages files exist", async () => {
  const required = [
    ".nojekyll",
    "_headers",
    "index.html",
    "styles.css",
    "favicon.svg",
    "site.js",
    "site-actions.js",
    "js/app.js",
    "js/intel-core.js",
    "webin_intel_hub.hocon",
    "webin_intel_hub.network.json",
    "agent-manifest.json",
    "links.json",
    "agent-mcp.json",
    ".well-known/nsdeploy.json",
    ".well-known/nsdeploy-agent.json",
    ".well-known/agent-card.json",
    "bridge/action-bridge.html",
    "bridge/agent-manifest.json",
    "bridge/bridge-actions.js",
    "runtime/index.js",
    "runtime/engine.js",
    "runtime/kernel.js",
    "runtime/hocon.js",
    "runtime/actions.js",
    "runtime/sandbox-worker.js",
  ];
  for (const rel of required) {
    await access(path.join(DOCS_DIR, rel));
  }
  return `${required.length} required artifacts verified`;
});

// ---------------------------------------------------------------------------
// SUITE B: Official Runtime HOCON / Network / Manifest Conformance
// ---------------------------------------------------------------------------
await runCheck("B:Spec", "Official runtime parseHocon() & validateNetwork() pass with 0 errors", async () => {
  const hoconMod = await import(pathToFileURL(path.join(DOCS_DIR, "runtime/hocon.js")).href);
  const kernelMod = await import(pathToFileURL(path.join(DOCS_DIR, "runtime/kernel.js")).href);

  const hoconText = (await readFile(path.join(DOCS_DIR, "webin_intel_hub.hocon"), "utf8")).replace(/\r\n/g, "\n");
  const parsedHocon = hoconMod.parseHocon(hoconText);
  const netJson = await readJson("webin_intel_hub.network.json");

  const net = new kernelMod.AgentNetwork(netJson, "webin_intel_hub");
  const validation = kernelMod.validateNetwork(net);
  assert.equal(validation.errors.length, 0, `Validation errors: ${validation.errors.join("; ")}`);
  const frontMan = net.findFrontMan();
  assert.equal(frontMan, "coordinator_agent", `Expected front_man coordinator_agent, got ${frontMan}`);

  const llmAgents = netJson.tools.filter((t) => typeof t.instructions === "string").map((t) => t.name);
  assert.deepEqual(llmAgents, [
    "coordinator_agent",
    "ai_security_finops_agent",
    "market_intelligence_agent",
  ]);
  const toolboxAgents = netJson.tools.filter((t) => typeof t.toolbox === "string").map((t) => t.name);
  assert.equal(toolboxAgents.length, 7, "Expected 7 website_* toolbox agents");
  assert.ok(parsedHocon.metadata?.description, "HOCON metadata.description present");
  return `3 LLM agents + 7 toolbox agents, front_man=${frontMan}, 0 errors`;
});

await runCheck("B:Spec", "Manifest, discovery files, bridge manifest, and A2A card are consistent", async () => {
  const manifest = await readJson("agent-manifest.json");
  const netJson = await readJson("webin_intel_hub.network.json");
  const links = await readJson("links.json");
  const agentMcp = await readJson("agent-mcp.json");
  const wkNsdeploy = await readJson(".well-known/nsdeploy.json");
  const wkNsdeployAgent = await readJson(".well-known/nsdeploy-agent.json");
  const wkAgentCard = await readJson(".well-known/agent-card.json");
  const bridgeManifest = await readJson("bridge/agent-manifest.json");

  assert.equal(manifest.deployment?.mode, "static");
  assert.equal(manifest.deployment?.direct_byok, true);
  assert.equal(manifest.peer_policy?.mode, "closed");
  assert.deepEqual(manifest.allowed_peers, ["https://agent-atlas-phi.vercel.app"]);
  assert.equal(manifest.networks[0].name, "webin_intel_hub");
  assert.equal(manifest.networks[0].front_man, "coordinator_agent");
  assert.equal(manifest.networks[0].hocon, "./webin_intel_hub.network.json");
  assert.deepEqual(manifest.networks[0].sample_queries, netJson.metadata.sample_queries);
  assert.equal(manifest.actions.bridge, "./bridge/action-bridge.html");
  assert.deepEqual(wkNsdeploy, manifest.linking);
  assert.deepEqual(agentMcp, manifest.agent_mcp);
  assert.deepEqual(wkNsdeployAgent, manifest.agent_mcp);
  assert.equal(links.version, 1);
  assert.ok(Object.hasOwn(links.networks, "webin_intel_hub"));
  assert.equal(bridgeManifest.networks[0].name, "webin_intel_hub");
  assert.equal(bridgeManifest.actions.module, "./bridge-actions.js");
  assert.equal(wkAgentCard.provider?.organization, "Webin Studio");
  assert.equal(wkAgentCard.extensions?.openAgenticWeb?.profile, "MVP-0.3");
  return "All 8 JSON artifacts cross-verified";
});

// ---------------------------------------------------------------------------
// SUITE C: JS/HTML Syntax & Official ActionRegistry Contract Verification
// ---------------------------------------------------------------------------
await runCheck("C:Syntax", "All authored JS modules pass Node syntax check & HTML has zero 3rd-party scripts", async () => {
  const jsFiles = [
    path.join(DOCS_DIR, "js/intel-core.js"),
    path.join(DOCS_DIR, "js/app.js"),
    path.join(DOCS_DIR, "site.js"),
    path.join(DOCS_DIR, "site-actions.js"),
    path.join(DOCS_DIR, "bridge/bridge-actions.js"),
    path.join(ROOT_DIR, "tests/verify_conformance.mjs"),
  ];
  for (const file of jsFiles) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }

  const html = await readFile(path.join(DOCS_DIR, "index.html"), "utf8");
  for (const needle of [
    'id="agent-app"',
    'data-ns-slot="header"',
    'data-ns-slot="chat"',
    'data-ns-slot="agents"',
    'data-ns-slot="settings"',
    'id="assistant-status"',
    'src="./js/app.js"',
    'src="./site.js"',
  ]) {
    assert.ok(html.includes(needle), `index.html missing required markup: ${needle}`);
  }
  assert.equal(
    /<script[^>]+src=["']https?:\/\//i.test(html),
    false,
    "index.html must load zero third-party scripts (MVP §4 BYOK threat boundary)",
  );
  return `${jsFiles.length} JS modules syntax-clean; index.html slots & zero-3rd-party-script verified`;
});

await runCheck("C:Actions", "site-actions.js and bridge-actions.js pass official runtime ActionRegistry validation", async () => {
  const { ActionRegistry } = await import(pathToFileURL(path.join(DOCS_DIR, "runtime/actions.js")).href);
  const siteActionsMod = await import(pathToFileURL(path.join(DOCS_DIR, "site-actions.js")).href);
  const bridgeActionsMod = await import(pathToFileURL(path.join(DOCS_DIR, "bridge/bridge-actions.js")).href);
  const manifest = await readJson("agent-manifest.json");

  const scope = {
    origin: "https://webinstudio-plugins.github.io",
    base: "https://webinstudio-plugins.github.io/webin-agentic-web-hub",
    network: "webin_intel_hub",
  };

  const localReg = new ActionRegistry();
  siteActionsMod.registerActions({
    register(def) {
      return localReg.register(scope, def);
    },
  });

  const localEntries = [...localReg.entries.values()];
  const localNames = localEntries.map((e) => e.name).sort();
  const manifestTools = [...manifest.actions.agentTools].sort();
  assert.deepEqual(localNames, manifestTools, "Registered local actions must match manifest actions.agentTools");

  const writeTool = localEntries.find((e) => e.effect === "write");
  assert.ok(writeTool && /only when the visitor asks/i.test(writeTool.description), "Write action warns to call only when visitor asks");

  const irrevTool = localEntries.find((e) => e.effect === "irreversible");
  assert.equal(irrevTool?.name, "seal_audit_dossier");
  assert.deepEqual(irrevTool?.slyData?.writes, ["dossier_sha256"]);

  const bridgeReg = new ActionRegistry();
  bridgeActionsMod.registerActions({
    register(def) {
      return bridgeReg.register(scope, def);
    },
  });
  const bridgeEntries = [...bridgeReg.entries.values()];
  assert.equal(bridgeEntries.length, 5, "Bridge must expose exactly 5 public read-only actions");
  for (const entry of bridgeEntries) {
    assert.equal(entry.effect, "read", `Bridge action ${entry.name} must be read-only`);
    assert.equal(entry.availability, "bridge", `Bridge action ${entry.name} must have availability=bridge`);
    assert.deepEqual(entry.callerOrigins, ["*"], `Bridge action ${entry.name} shares public read with "*"`);
  }

  // Verify ActionRegistry execute() dispatches bridge read cleanly
  const hubRef = bridgeEntries.find((e) => e.name === "get_hub_state").ref;
  const plan = bridgeReg.prepare({ kind: "action", action: hubRef, arguments: {} });
  const receipts = await bridgeReg.execute(plan, () => true, "conformance-test");
  assert.equal(receipts[0].status, "succeeded");
  assert.equal(receipts[0].result.provider, "Webin Studio");

  return `7 local site actions + 5 read-only bridge actions validated & executed via ActionRegistry`;
});

// ---------------------------------------------------------------------------
// SUITE D: Deterministic Scanner, sly_data Privacy, Optimistic Version & SHA-256
// ---------------------------------------------------------------------------
await runCheck("D:Security", "mcp.json scanner detects & redacts secrets locally without leaking raw tokens", async () => {
  const core = await import(pathToFileURL(path.join(DOCS_DIR, "js/intel-core.js")).href);
  const riskyCfg = core.buildSampleMcpConfig("risky");
  const riskyReport = core.scanMcpConfig(riskyCfg);
  assert.equal(riskyReport.ok, true);
  assert.ok(riskyReport.findings.length >= 5, "Risky sample should trigger >= 5 findings");
  assert.ok(riskyReport.redactionCount >= 2, "Risky sample should redact >= 2 credentials");
  assert.ok(riskyReport.securityScore < 40, `Expected risky score < 40, got ${riskyReport.securityScore}`);
  const serialized = JSON.stringify(riskyReport);
  assert.equal(serialized.includes("9f8e7d6c5b4a3210abcd"), false, "Raw API key must never appear in scan output");
  assert.equal(serialized.includes("demo_token_replace_with_env_var_001"), false, "Raw Bearer token must never appear in scan output");

  const hardenedCfg = core.buildSampleMcpConfig("hardened");
  const hardenedReport = core.scanMcpConfig(hardenedCfg);
  assert.equal(hardenedReport.ok, true);
  assert.equal(hardenedReport.findings.length, 0);
  assert.equal(hardenedReport.securityScore, 100);
  assert.equal(hardenedReport.riskGrade, "A");
  return `Risky score ${riskyReport.securityScore}/100 (${riskyReport.redactionCount} redacted), Hardened score 100/100 (Grade A)`;
});

await runCheck("D:Crypto", "Optimistic version check, sly_data isolation, and Web Crypto SHA-256 tamper detection", async () => {
  const { App } = await import(pathToFileURL(path.join(DOCS_DIR, "js/app.js")).href);
  const { AssistantMount } = await import(pathToFileURL(path.join(DOCS_DIR, "site.js")).href);
  const core = await import(pathToFileURL(path.join(DOCS_DIR, "js/intel-core.js")).href);

  const noteRes = App.page.addAuditNote("mcp-security", "Verified local secret redaction before publishing.");
  assert.equal(noteRes.ok, true);
  const currentVersion = noteRes.version;

  // Stale expectedVersion must be refused by checkSealDossier and AssistantMount.reviewDetails
  const staleReview = AssistantMount.reviewDetails("seal_audit_dossier", {
    analystName: "Alex Kim",
    scopeLabel: "Conformance Check",
    expectedVersion: currentVersion - 1,
  });
  assert.ok(staleReview.refusal, "Stale version must refuse confirmation dialog");

  const validReview = AssistantMount.reviewDetails("seal_audit_dossier", {
    analystName: "Alex Kim",
    scopeLabel: "Conformance Check",
    expectedVersion: currentVersion,
  });
  assert.equal(validReview.refusal, undefined);
  assert.equal(validReview.Analyst, "Alex Kim");

  // Seal with private sly_data and verify it NEVER leaks into getState()
  const secretCodename = "INTERNAL-SECRET-CODENAME-999";
  const sealed = await App.page.sealAuditDossier(
    { analystName: "Alex Kim", scopeLabel: "Conformance Check", expectedVersion: currentVersion },
    { project_codename: secretCodename, monthly_budget_usd: 450 },
  );
  assert.equal(sealed.ok, true);
  assert.match(sealed.sly_data.dossier_sha256, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(App.page.getState()).includes(secretCodename), false, "sly_data leaked into getState()");

  // Verify intact seal & 1-byte tamper detection
  const record = App.page.sealedDossiers[App.page.sealedDossiers.length - 1];
  const intact = await core.verifyDossierSeal(record);
  assert.equal(intact.valid, true);

  const tampered = structuredClone(record);
  tampered.canonicalPayload.analystName = "Alex Kim!";
  const tamperCheck = await core.verifyDossierSeal(tampered);
  assert.equal(tamperCheck.valid, false);
  return `SHA-256 ${sealed.sly_data.dossier_sha256.slice(0, 12)}… verified intact & rejected 1-byte tamper`;
});

// ---------------------------------------------------------------------------
// SUITE E: Live Free-Endpoint Multi-Agent Orchestration E2E
// ---------------------------------------------------------------------------
await runCheck("E:LiveE2E", "Zero-Key 3-Agent Orchestrator fetches all 3 live Webin Studio MCP datasets", async () => {
  const core = await import(pathToFileURL(path.join(DOCS_DIR, "js/intel-core.js")).href);
  const res = await core.runZeroKeyMission("full-briefing", {
    mcpConfigText: core.buildSampleMcpConfig("risky"),
    privateVault: { projectCodename: "Local-Test", monthlyBudgetUsd: 300 },
  });

  assert.equal(res.aiMcpIntel?.ok, true, `ai-mcp-intel failed: ${res.aiMcpIntel?.reason}`);
  assert.ok(res.aiMcpIntel.totalCatalogModels >= 400, `Expected >=400 models, got ${res.aiMcpIntel.totalCatalogModels}`);
  assert.ok(res.aiMcpIntel.osvCves.length >= 1, "Expected >=1 live OSV CVE");

  assert.equal(res.krSignals?.ok, true, `kr-corporate-signals failed: ${res.krSignals?.reason}`);
  assert.ok(res.krSignals.kospi?.closePrice > 0, "Expected live KOSPI closePrice > 0");
  assert.equal(res.krSignals.company?.ticker, "005930");
  assert.ok(res.krSignals.company?.closePriceKrw > 0, "Expected live Samsung KRW close > 0");

  assert.equal(res.saasPricing?.ok, true, `saas-pricing failed: ${res.saasPricing?.reason}`);
  assert.equal(res.saasPricing.vendor, "GitHub");
  assert.ok(res.saasPricing.plans.length >= 2, "Expected >=2 live GitHub plans");

  assert.equal(res.mcpAudit?.ok, true);
  assert.equal(res.budgetCheck?.evaluatedLocallyInBrowser, true);
  assert.ok(res.trace.length >= 7, "Expected >=7 multi-agent trace spans");
  return `3 live datasets (${res.aiMcpIntel.transport}) + local scan in ${res.totalLatencyMs} ms (models=${res.aiMcpIntel.totalCatalogModels}, KOSPI=${res.krSignals.kospi.closePriceDisplay}, 005930=${res.krSignals.company.closePriceKrw.toLocaleString()} KRW, GitHub=${res.saasPricing.plans.length} plans)`;
});

// ---------------------------------------------------------------------------
// SUITE F: Strict Brand & Tax Firewall Audit
// ---------------------------------------------------------------------------
await runCheck("F:Firewall", "Zero unauthorized brand/entity leaks across all submission files", async () => {
  // Construct forbidden patterns dynamically so literal tokens never appear in test source
  const forbidden = [
    ["chronicle", "media"].join(" "),
    ["chronicle", "media"].join(""),
    ["\uD06C\uB85C\uB2C8\uD074", "\uBBF8\uB514\uC5B4"].join(""),
    ["198", "21", "02538"].join("-"),
  ];

  const files = [
    ...(await walkFiles(DOCS_DIR)),
    path.join(ROOT_DIR, "README.md"),
    path.join(ROOT_DIR, "DEVPOST_SUBMISSION.md"),
  ];

  let scanned = 0;
  for (const file of files) {
    if (file.includes(`${path.sep}runtime${path.sep}`)) continue;
    const text = (await readFile(file, "utf8")).toLowerCase();
    scanned += 1;
    for (const token of forbidden) {
      assert.equal(
        text.includes(token.toLowerCase()),
        false,
        `Firewall violation in ${path.relative(ROOT_DIR, file)}`,
      );
    }
  }
  return `Scanned ${scanned} authored/published files — 0 leaks`;
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;
console.log(`\n=== Result: ${passed}/${results.length} PASSED (${failed} failures) ===`);
if (failed > 0) {
  process.exitCode = 1;
}
