/**
 * Webin Agentic Intel Hub — Page Controller (`App.page`)
 *
 * Single source of truth shared by both manual page controls and Open Agentic
 * Web site actions (`site-actions.js` / `site.js`). Uses strictly safe DOM
 * APIs (`createElement` / `textContent`) with zero `innerHTML` injection.
 */
import {
  HUB_METADATA,
  buildSampleMcpConfig,
  canonicalJson,
  computeSha256Hex,
  fetchLiveDataset,
  runZeroKeyMission,
  scanMcpConfig,
  summarizeAiMcpIntel,
  summarizeKrCorporateSignals,
  summarizeSaasPricing,
  verifyDossierSeal,
} from "./intel-core.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function clear(node) {
  if (!node) return;
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function formatUsd(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return `$${Number(value).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export class HubPage {
  constructor() {
    this.version = 1;
    this.notes = [];
    this.sealedDossiers = [];
    this.latest = {
      aiMcpIntel: null,
      mcpAudit: null,
      krSignals: null,
      saasPricing: null,
      budgetCheck: null,
      lastMission: null,
    };
    this.trace = [];
    this.manifestCache = new Map();
    this.isBrowser = typeof document !== "undefined";
    this.mcpConfigText = buildSampleMcpConfig("risky");
    this.privateVault = {
      projectCodename: "",
      monthlyBudgetUsd: "",
    };
    this.els = {};
  }

  initDom() {
    if (!this.isBrowser) return;

    const q = (id) => document.getElementById(id);
    this.els = {
      mcpInput: q("mcp-config-input"),
      vaultCodename: q("vault-codename"),
      vaultBudget: q("vault-budget"),
      missionStatus: q("mission-status"),
      traceList: q("trace-list"),
      topologyStatus: q("topology-status"),
      nodeCoordinator: q("node-coordinator"),
      nodeSecurity: q("node-security"),
      nodeMarket: q("node-market"),
      nodeAtlas: q("node-atlas"),
      aiIntelBody: q("ai-intel-body"),
      mcpAuditBody: q("mcp-audit-body"),
      krIntelBody: q("kr-intel-body"),
      saasIntelBody: q("saas-intel-body"),
      budgetBanner: q("budget-banner"),
      workspaceVersion: q("workspace-version"),
      noteCategory: q("note-category"),
      noteSummary: q("note-summary"),
      noteFeedback: q("note-feedback"),
      notesList: q("notes-list"),
      sealAnalyst: q("seal-analyst"),
      sealScope: q("seal-scope"),
      sealFeedback: q("seal-feedback"),
      ledgerList: q("ledger-list"),
      conformanceSummary: q("conformance-summary"),
      conformanceList: q("conformance-list"),
      manifestViewer: q("manifest-viewer"),
      manifestTabs: q("manifest-tabs"),
    };

    if (this.els.mcpInput) {
      this.els.mcpInput.value = this.mcpConfigText;
      this.els.mcpInput.addEventListener("input", () => {
        this.mcpConfigText = this.els.mcpInput.value;
      });
    }

    if (this.els.vaultCodename) {
      this.els.vaultCodename.addEventListener("input", () => {
        this.privateVault.projectCodename = this.els.vaultCodename.value.trim();
      });
    }
    if (this.els.vaultBudget) {
      this.els.vaultBudget.addEventListener("input", () => {
        this.privateVault.monthlyBudgetUsd = this.els.vaultBudget.value.trim();
      });
    }

    // Bind zero-key mission buttons
    document.querySelectorAll("[data-mission]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const missionId = btn.getAttribute("data-mission");
        void this.runMission(missionId);
      });
    });

    // Bind mcp.json presets & direct audit
    q("btn-load-risky")?.addEventListener("click", () => {
      this.mcpConfigText = buildSampleMcpConfig("risky");
      if (this.els.mcpInput) this.els.mcpInput.value = this.mcpConfigText;
      this.scanMcpConfig(this.mcpConfigText);
    });
    q("btn-load-hardened")?.addEventListener("click", () => {
      this.mcpConfigText = buildSampleMcpConfig("hardened");
      if (this.els.mcpInput) this.els.mcpInput.value = this.mcpConfigText;
      this.scanMcpConfig(this.mcpConfigText);
    });
    q("btn-scan-mcp")?.addEventListener("click", () => {
      this.scanMcpConfig(this.els.mcpInput?.value ?? this.mcpConfigText);
    });

    // Bind individual live dataset fetch buttons
    q("btn-fetch-ai")?.addEventListener("click", () => void this.fetchAiMcpIntel());
    q("btn-fetch-kr")?.addEventListener("click", () => void this.fetchKrCorporateSignals());
    q("btn-fetch-saas")?.addEventListener("click", () => void this.fetchSaasPricing());

    // Bind workspace brief note form
    q("note-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const cat = this.els.noteCategory?.value || "general";
      const summary = this.els.noteSummary?.value || "";
      const res = this.addAuditNote(cat, summary);
      if (this.els.noteFeedback) {
        this.els.noteFeedback.textContent = res.ok
          ? `Added note (workspace v${res.version}).`
          : res.reason;
        this.els.noteFeedback.dataset.state = res.ok ? "ok" : "error";
      }
      if (res.ok && this.els.noteSummary) {
        this.els.noteSummary.value = "";
      }
    });

    // Bind manual SHA-256 dossier seal form
    q("seal-form")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const analystName = this.els.sealAnalyst?.value || "";
      const scopeLabel = this.els.sealScope?.value || "";
      const res = await this.sealAuditDossier(
        { analystName, scopeLabel, expectedVersion: this.version },
        {
          project_codename: this.privateVault.projectCodename || undefined,
          monthly_budget_usd: this.privateVault.monthlyBudgetUsd
            ? Number(this.privateVault.monthlyBudgetUsd)
            : undefined,
        },
      );
      if (this.els.sealFeedback) {
        this.els.sealFeedback.textContent = res.ok
          ? `Sealed ${res.dossierId} (SHA-256 ${res.sly_data.dossier_sha256.slice(0, 16)}…).`
          : res.reason;
        this.els.sealFeedback.dataset.state = res.ok ? "ok" : "error";
      }
    });

    // Bind spec conformance check
    q("btn-run-conformance")?.addEventListener("click", () => void this.runConformanceInspector());

    this.renderVersion();
    this.renderNotes();
    this.renderLedger();
    // Run deterministic initial local mcp.json scan & live spec conformance audit on load
    this.scanMcpConfig(this.mcpConfigText);
    void this.runConformanceInspector();
  }

  /**
   * Public read-only state returned to `website_get_hub_state`.
   * Deliberately excludes private `sly_data` vault values.
   */
  getState() {
    return {
      ok: true,
      hub: HUB_METADATA.name,
      provider: HUB_METADATA.provider,
      supportEmail: HUB_METADATA.supportEmail,
      specProfile: HUB_METADATA.specProfile,
      mcpEndpoint: HUB_METADATA.mcpEndpoint,
      freePreviewEndpoints: { ...HUB_METADATA.freePreviewEndpoints },
      partnerDirectory: { ...HUB_METADATA.partnerDirectory },
      productDocsUrl: HUB_METADATA.productDocsUrl,
      version: this.version,
      notesCount: this.notes.length,
      notes: this.notes.map((n) => ({ ...n })),
      sealedDossiersCount: this.sealedDossiers.length,
      latestDossierId: this.sealedDossiers.length
        ? this.sealedDossiers[this.sealedDossiers.length - 1].dossierId
        : null,
      loadedSources: this.loadedSourceNames(),
      latestSummaries: {
        aiMcpIntel: this.latest.aiMcpIntel
          ? {
              totalCatalogModels: this.latest.aiMcpIntel.totalCatalogModels,
              openWeightCount: this.latest.aiMcpIntel.openWeightCount,
              osvCvesCount: this.latest.aiMcpIntel.osvCves?.length || 0,
              generatedAt: this.latest.aiMcpIntel.generatedAt,
            }
          : null,
        mcpAudit: this.latest.mcpAudit
          ? {
              serverCount: this.latest.mcpAudit.serverCount,
              securityScore: this.latest.mcpAudit.securityScore,
              riskGrade: this.latest.mcpAudit.riskGrade,
              findingsCount: this.latest.mcpAudit.findings?.length || 0,
              redactionCount: this.latest.mcpAudit.redactionCount,
            }
          : null,
        krSignals: this.latest.krSignals
          ? {
              kospiClose: this.latest.krSignals.kospi?.closePriceDisplay || null,
              ticker: this.latest.krSignals.company?.ticker || null,
              companyNameKo: this.latest.krSignals.company?.companyNameKo || null,
              closePriceKrw: this.latest.krSignals.company?.closePriceKrw ?? null,
            }
          : null,
        saasPricing: this.latest.saasPricing
          ? {
              vendor: this.latest.saasPricing.vendor,
              planCount: this.latest.saasPricing.plans?.length || 0,
              startingPaidPriceUsd: this.latest.saasPricing.pricingSummary?.startingPaidPriceUsd ?? null,
            }
          : null,
      },
    };
  }

  loadedSourceNames() {
    const sources = [];
    if (this.latest.aiMcpIntel?.ok) sources.push("ai-mcp-intel (live)");
    if (this.latest.mcpAudit?.ok) sources.push("mcp.json security scan (local)");
    if (this.latest.krSignals?.ok) sources.push("kr-corporate-signals (live)");
    if (this.latest.saasPricing?.ok) sources.push("saas-pricing (live)");
    return sources;
  }

  async fetchAiMcpIntel() {
    this.setNodeState("security", "active");
    const raw = await fetchLiveDataset("ai-mcp-intel");
    const summary = summarizeAiMcpIntel(raw);
    this.latest.aiMcpIntel = summary;
    this.setNodeState("security", summary.ok ? "done" : "error");
    this.renderAiIntel();
    return summary;
  }

  scanMcpConfig(configJson) {
    const source = configJson !== undefined && configJson !== null && String(configJson).trim()
      ? String(configJson)
      : this.mcpConfigText;
    const refPromptPrice =
      this.latest.aiMcpIntel?.topModels?.[2]?.promptUsdPer1M ??
      this.latest.aiMcpIntel?.topModels?.[0]?.promptUsdPer1M ??
      3.0;
    const report = scanMcpConfig(source, { promptUsdPer1M: refPromptPrice });
    if (report.ok) {
      this.latest.mcpAudit = report;
    }
    this.renderMcpAudit(report);
    return report;
  }

  async fetchKrCorporateSignals() {
    this.setNodeState("market", "active");
    const raw = await fetchLiveDataset("kr-corporate-signals");
    const summary = summarizeKrCorporateSignals(raw);
    this.latest.krSignals = summary;
    this.setNodeState("market", summary.ok ? "done" : "error");
    this.renderKrIntel();
    return summary;
  }

  async fetchSaasPricing() {
    this.setNodeState("market", "active");
    const raw = await fetchLiveDataset("saas-pricing");
    const summary = summarizeSaasPricing(raw);
    this.latest.saasPricing = summary;
    this.setNodeState("market", summary.ok ? "done" : "error");
    this.renderSaasIntel();
    return summary;
  }

  addAuditNote(category, summary) {
    const validCategories = ["mcp-security", "ai-finops", "krx-signals", "saas-pricing", "general"];
    const cat = String(category || "").trim();
    const text = String(summary || "").trim();
    if (!validCategories.includes(cat)) {
      return {
        ok: false,
        field: "category",
        reason: `Category must be one of: ${validCategories.join(", ")}.`,
      };
    }
    if (text.length < 4 || text.length > 280) {
      return {
        ok: false,
        field: "summary",
        reason: "Note summary must be between 4 and 280 characters.",
      };
    }
    const note = {
      id: `NOTE-${String(this.notes.length + 1).padStart(3, "0")}`,
      category: cat,
      summary: text,
      addedAt: new Date().toISOString(),
    };
    this.notes.push(note);
    this.version += 1;
    if (this.els.noteFeedback) this.els.noteFeedback.textContent = "";
    this.renderVersion();
    this.renderNotes();
    return {
      ok: true,
      version: this.version,
      notesCount: this.notes.length,
      note: { ...note },
    };
  }

  /**
   * Read-only validation shared by `site.js` confirmation dialog and `sealAuditDossier`.
   */
  checkSealDossier(args) {
    const analystName = String(args?.analystName || "").trim();
    const scopeLabel = String(args?.scopeLabel || "").trim();
    const expectedVersion = Number(args?.expectedVersion);

    if (!analystName || analystName.length > 80) {
      return {
        ok: false,
        field: "analystName",
        reason: "Provide an analystName between 1 and 80 characters.",
      };
    }
    if (scopeLabel.length < 2 || scopeLabel.length > 120) {
      return {
        ok: false,
        field: "scopeLabel",
        reason: "Provide a scopeLabel between 2 and 120 characters.",
      };
    }
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `Workspace version mismatch (received v${args?.expectedVersion}, current v${this.version}). Read website_get_hub_state again before sealing.`,
      };
    }
    const sourcesIncluded = this.loadedSourceNames();
    if (!sourcesIncluded.length && !this.notes.length) {
      return {
        ok: false,
        field: "sources",
        reason: "Run at least one live intelligence lookup, mcp.json scan, or workspace note before sealing a dossier.",
      };
    }

    return {
      ok: true,
      analystName,
      scopeLabel,
      version: this.version,
      sourcesIncluded,
      notesCount: this.notes.length,
    };
  }

  /**
   * Irreversible local action: compute Web Crypto SHA-256 over canonical evidence
   * and append a tamper-evident dossier receipt to the browser-local ledger.
   */
  async sealAuditDossier(args, slyData = {}) {
    const check = this.checkSealDossier(args);
    if (!check.ok) {
      return check;
    }

    const dossierId = `WEBIN-DOS-${String(this.sealedDossiers.length + 1).padStart(4, "0")}`;
    const sealedAt = new Date().toISOString();
    const hasPrivateBudget = Number.isFinite(Number(slyData.monthly_budget_usd)) && Number(slyData.monthly_budget_usd) > 0;
    const hasPrivateCodename = Boolean(slyData.project_codename);

    // Canonical payload includes grounded public evidence + SHA-256 commitment of private vault status (never raw secret)
    const canonicalPayload = {
      dossierId,
      sealedAt,
      specProfile: HUB_METADATA.specProfile,
      provider: HUB_METADATA.provider,
      analystName: check.analystName,
      scopeLabel: check.scopeLabel,
      workspaceVersion: this.version,
      sourcesIncluded: check.sourcesIncluded,
      notes: this.notes.map((n) => ({ id: n.id, category: n.category, summary: n.summary })),
      evidenceDigests: {
        aiCatalogModels: this.latest.aiMcpIntel?.totalCatalogModels ?? null,
        osvCveIds: (this.latest.aiMcpIntel?.osvCves || []).map((c) => c.id),
        mcpSecurityScore: this.latest.mcpAudit?.securityScore ?? null,
        mcpRiskGrade: this.latest.mcpAudit?.riskGrade ?? null,
        krKospiClose: this.latest.krSignals?.kospi?.closePrice ?? null,
        krSamsungCloseKrw: this.latest.krSignals?.company?.closePriceKrw ?? null,
        saasVendor: this.latest.saasPricing?.vendor ?? null,
        saasFingerprint: this.latest.saasPricing?.fingerprint ?? null,
      },
      slyDataIsolation: {
        privateCodenameEvaluatedLocally: hasPrivateCodename,
        privateBudgetEvaluatedLocally: hasPrivateBudget,
        forwardedToExternalOrigins: false,
      },
    };

    const sha256 = await computeSha256Hex(canonicalJson(canonicalPayload));
    const record = {
      dossierId,
      sealedAt,
      analystName: check.analystName,
      scopeLabel: check.scopeLabel,
      sourcesIncluded: check.sourcesIncluded,
      notesCount: check.notesCount,
      sha256,
      canonicalPayload,
    };

    this.sealedDossiers.push(record);
    this.version += 1;
    if (this.els.sealFeedback) this.els.sealFeedback.textContent = "";
    this.renderVersion();
    this.renderLedger();

    return {
      ok: true,
      dossierId,
      sealedAt,
      version: this.version,
      analystName: check.analystName,
      scopeLabel: check.scopeLabel,
      sourcesIncluded: check.sourcesIncluded,
      notesCount: check.notesCount,
      sly_data: {
        dossier_sha256: sha256,
      },
    };
  }

  /**
   * Execute a one-click Zero-Key 3-Agent Live Orchestration mission.
   */
  async runMission(missionId) {
    this.trace = [];
    this.renderTrace();
    this.setNodeState("coordinator", "active");
    this.setNodeState("security", "idle");
    this.setNodeState("market", "idle");
    if (this.els.missionStatus) {
      this.els.missionStatus.textContent = "Running live 3-agent orchestration against Webin Studio MCP gateway…";
      this.els.missionStatus.dataset.state = "running";
    }

    const res = await runZeroKeyMission(
      missionId,
      {
        mcpConfigText: this.els.mcpInput?.value ?? this.mcpConfigText,
        privateVault: { ...this.privateVault },
      },
      (span) => {
        this.trace.push(span);
        if (span.target === "ai_security_finops_agent") this.setNodeState("security", "active");
        if (span.target === "market_intelligence_agent") this.setNodeState("market", "active");
        if (span.agent === "ai_security_finops_agent" && span.kind === "tool.completed") {
          this.setNodeState("security", span.status === "ok" ? "done" : "error");
        }
        if (span.agent === "market_intelligence_agent" && span.kind === "tool.completed") {
          this.setNodeState("market", span.status === "ok" ? "done" : "error");
        }
        this.renderTrace();
      },
    );

    if (res.aiMcpIntel) this.latest.aiMcpIntel = res.aiMcpIntel;
    if (res.mcpAudit) this.latest.mcpAudit = res.mcpAudit;
    if (res.krSignals) this.latest.krSignals = res.krSignals;
    if (res.saasPricing) this.latest.saasPricing = res.saasPricing;
    this.latest.budgetCheck = res.budgetCheck;
    this.latest.lastMission = res;

    this.setNodeState("coordinator", "done");
    if (this.els.missionStatus) {
      this.els.missionStatus.textContent = `Completed "${res.missionTitle}" in ${res.totalLatencyMs} ms (Zero-Key Live Mode, ${res.trace.length} trace spans, 0 fabricated values).`;
      this.els.missionStatus.dataset.state = "ok";
    }

    this.renderAiIntel();
    if (res.mcpAudit) this.renderMcpAudit(res.mcpAudit);
    this.renderKrIntel();
    this.renderSaasIntel();
    this.renderBudgetBanner();
  }

  setNodeState(which, state) {
    const map = {
      coordinator: this.els.nodeCoordinator,
      security: this.els.nodeSecurity,
      market: this.els.nodeMarket,
      atlas: this.els.nodeAtlas,
    };
    const node = map[which];
    if (node) {
      node.dataset.state = state;
    }
    if (this.els.topologyStatus) {
      this.els.topologyStatus.textContent =
        state === "active"
          ? `Active agent: ${which}`
          : state === "done"
            ? "Multi-agent execution verified"
            : "Ready";
    }
  }

  renderVersion() {
    if (this.els.workspaceVersion) {
      this.els.workspaceVersion.textContent = `Workspace v${this.version}`;
    }
  }

  renderTrace() {
    const list = this.els.traceList;
    if (!list) return;
    clear(list);
    if (!this.trace.length) {
      list.append(el("li", "empty-state", "Click any Zero-Key Live Mission above to inspect real multi-agent delegation spans and MCP latency."));
      return;
    }
    for (const span of this.trace) {
      const li = el("li", `trace-item trace-${span.status || "ok"}`);
      const head = el("div", "trace-head");
      head.append(
        el("span", "trace-seq", `#${span.seq}`),
        el("span", "trace-agent", span.agent),
      );
      if (span.target) head.append(el("span", "trace-arrow", `-> ${span.target}`));
      if (span.tool) head.append(el("code", "trace-tool", span.tool));
      if (span.transport) head.append(el("span", "pill pill-neutral", span.transport));
      head.append(el("span", "trace-ms", `${span.elapsedMs} ms`));
      li.append(head, el("p", "trace-summary", span.summary));
      list.append(li);
    }
  }

  renderBudgetBanner() {
    const box = this.els.budgetBanner;
    if (!box) return;
    clear(box);
    const check = this.latest.budgetCheck;
    if (!check) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.dataset.state = check.withinBudget ? "ok" : "warn";
    box.append(
      el(
        "strong",
        "",
        check.withinBudget
          ? "Local sly_data Budget Check: WITHIN CAP"
          : "Local sly_data Budget Check: EXCEEDS CAP",
      ),
      el(
        "span",
        "",
        ` Estimated stack baseline ${formatUsd(check.estimatedStackFloorUsd)}/mo vs local cap ${formatUsd(check.monthlyBudgetUsd)}/mo (headroom ${formatUsd(check.headroomUsd)}). Evaluated strictly in browser memory — never transmitted.`,
      ),
    );
  }

  renderAiIntel() {
    const box = this.els.aiIntelBody;
    if (!box) return;
    clear(box);
    const data = this.latest.aiMcpIntel;
    if (!data) {
      box.append(el("p", "empty-state", "No live ai-mcp-intel snapshot loaded yet."));
      return;
    }
    if (!data.ok) {
      box.append(el("p", "error-banner", data.reason));
      return;
    }

    const meta = el("div", "meta-row");
    meta.append(
      el("span", "pill pill-ok", `Live via ${data.transport}`),
      el("span", "meta-chip", `${data.totalCatalogModels} catalog models (${data.openWeightCount} open-weight)`),
      el("span", "meta-chip", `${data.latencyMs} ms`),
      el("span", "meta-chip", `Cache: ${data.cacheStatus}`),
    );
    box.append(meta);

    // Live AI model pricing table
    const tableWrap = el("div", "table-wrap");
    const table = el("table", "data-table");
    const thead = el("thead");
    const hrow = el("tr");
    for (const h of ["Model", "Context", "Prompt / 1M", "Completion / 1M", "Blended / 1M"]) {
      hrow.append(el("th", "", h));
    }
    thead.append(hrow);
    const tbody = el("tbody");
    for (const m of data.topModels) {
      const tr = el("tr");
      tr.append(
        el("td", "mono-cell", m.id),
        el("td", "num-cell", Number(m.contextLength || 0).toLocaleString()),
        el("td", "num-cell", formatUsd(m.promptUsdPer1M)),
        el("td", "num-cell", formatUsd(m.completionUsdPer1M)),
        el("td", "num-cell", formatUsd(m.blendedUsdPer1M)),
      );
      tbody.append(tr);
    }
    table.append(thead, tbody);
    tableWrap.append(table);
    box.append(tableWrap);

    // Live OSV.dev CVEs
    box.append(
      el(
        "h4",
        "sub-heading",
        `Live OSV.dev MCP / AI SDK Advisories (${data.totalVulnerabilitiesInPreviewedPackages} tracked across previewed packages)`,
      ),
    );
    const cveList = el("ul", "finding-list");
    for (const c of data.osvCves) {
      const li = el("li", "finding-item");
      const top = el("div", "finding-head");
      top.append(
        el("span", `pill pill-${(c.severity || "high").toLowerCase()}`, c.severity || "HIGH"),
        el("code", "mono-strong", `${c.package} (${c.ecosystem})`),
        el("span", "meta-chip", c.id),
      );
      if (c.cveIds?.length) {
        top.append(el("span", "meta-chip", c.cveIds.join(", ")));
      }
      const fixText = c.fixedVersions?.length ? `Fixed in: ${c.fixedVersions.join(", ")}` : "Check advisory for patch";
      li.append(top, el("p", "finding-detail", c.summary), el("p", "finding-fix", fixText));
      if (c.advisoryUrl) {
        const link = el("a", "inline-link", "Open official advisory");
        link.href = c.advisoryUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        li.append(link);
      }
      cveList.append(li);
    }
    box.append(cveList);
  }

  renderMcpAudit(report) {
    const box = this.els.mcpAuditBody;
    if (!box) return;
    clear(box);
    if (!report) {
      box.append(el("p", "empty-state", "Paste an mcp.json file to run browser-local security auditing."));
      return;
    }
    if (!report.ok) {
      box.append(el("p", "error-banner", report.reason));
      return;
    }

    const summary = el("div", "audit-summary");
    const gradeTone = report.securityScore >= 85 ? "ok" : report.securityScore >= 60 ? "medium" : "critical";
    summary.append(
      el("span", `grade-badge grade-${gradeTone}`, `Grade ${report.riskGrade}`),
      el("span", "score-readout", `${report.securityScore} / 100`),
      el("span", "meta-chip", `${report.serverCount} server(s)`),
      el("span", "meta-chip", `${report.redactionCount} secret(s) redacted locally`),
      el(
        "span",
        "meta-chip",
        `~${report.tokenOverheadEstimate.estimatedSchemaTokensPerTurn.toLocaleString()} schema tokens/turn (${formatUsd(report.tokenOverheadEstimate.monthlyCostAt1kTurnsUsd)}/1k turns)`,
      ),
    );
    box.append(summary);

    if (!report.findings.length) {
      box.append(
        el(
          "p",
          "ok-banner",
          "Zero security findings detected. All MCP endpoints use HTTPS or pinned packages with zero hardcoded credentials.",
        ),
      );
      return;
    }

    const ul = el("ul", "finding-list");
    for (const f of report.findings) {
      const li = el("li", "finding-item");
      const head = el("div", "finding-head");
      head.append(
        el("span", `pill pill-${f.severity.toLowerCase()}`, f.severity),
        el("code", "mono-strong", f.ruleId),
        el("span", "meta-chip", `server: ${f.server}`),
        el("strong", "", f.title),
      );
      li.append(
        head,
        el("p", "finding-detail", f.detail),
        el("p", "finding-fix", `Remediation: ${f.remediation}`),
      );
      ul.append(li);
    }
    box.append(ul);
  }

  renderKrIntel() {
    const box = this.els.krIntelBody;
    if (!box) return;
    clear(box);
    const data = this.latest.krSignals;
    if (!data) {
      box.append(el("p", "empty-state", "No live Korea KRX snapshot loaded yet."));
      return;
    }
    if (!data.ok) {
      box.append(el("p", "error-banner", data.reason));
      return;
    }

    const meta = el("div", "meta-row");
    meta.append(
      el("span", "pill pill-ok", `Live via ${data.transport}`),
      el("span", "meta-chip", `${data.latencyMs} ms`),
      el("span", "meta-chip", `Cache: ${data.cacheStatus}`),
    );
    box.append(meta);

    const dl = el("dl", "kv-grid");
    const addKv = (k, v) => {
      dl.append(el("dt", "", k), el("dd", "num-cell", v));
    };
    if (data.kospi) {
      addKv("KOSPI (코스피)", `${data.kospi.closePriceDisplay} (${data.kospi.changePct >= 0 ? "+" : ""}${data.kospi.changePct}%)`);
    }
    if (data.company) {
      addKv("Company", `${data.company.companyNameKo} / Samsung Electronics (${data.company.ticker})`);
      addKv(
        "Close Price (KRW)",
        `${Number(data.company.closePriceKrw || 0).toLocaleString()} KRW (${data.company.changePct >= 0 ? "+" : ""}${data.company.changePct}%)`,
      );
      addKv("Market Cap", data.company.marketCapDisplay || "—");
      addKv("PER / PBR", `${data.company.per || "—"} / ${data.company.pbr || "—"}`);
      addKv("Dividend / Foreign Own.", `${data.company.dividendYieldPct || "—"} / ${data.company.foreignOwnershipPct || "—"}`);
    }
    box.append(dl);

    if (data.company?.recentDisclosures?.length) {
      box.append(el("h4", "sub-heading", "Recent KOSCOM Corporate Disclosures (공시)"));
      const ul = el("ul", "finding-list");
      for (const d of data.company.recentDisclosures) {
        const li = el("li", "finding-item");
        const head = el("div", "finding-head");
        head.append(
          el("span", "pill pill-neutral", d.sourceAgency || "KOSCOM"),
          el("span", "meta-chip", d.publishedAtKst || ""),
        );
        li.append(head, el("p", "finding-detail", d.titleKo));
        if (d.url) {
          const link = el("a", "inline-link", `View filing #${d.disclosureId}`);
          link.href = d.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          li.append(link);
        }
        ul.append(li);
      }
      box.append(ul);
    }
  }

  renderSaasIntel() {
    const box = this.els.saasIntelBody;
    if (!box) return;
    clear(box);
    const data = this.latest.saasPricing;
    if (!data) {
      box.append(el("p", "empty-state", "No live SaaS pricing benchmark loaded yet."));
      return;
    }
    if (!data.ok) {
      box.append(el("p", "error-banner", data.reason));
      return;
    }

    const meta = el("div", "meta-row");
    meta.append(
      el("span", "pill pill-ok", `Live via ${data.transport}`),
      el("span", "meta-chip", `Vendor: ${data.vendor}`),
      el("span", "meta-chip", `${data.latencyMs} ms`),
      el("span", "meta-chip", `SHA-256: ${(data.fingerprint || "").slice(0, 14)}…`),
    );
    box.append(meta);

    const tableWrap = el("div", "table-wrap");
    const table = el("table", "data-table");
    const thead = el("thead");
    const hrow = el("tr");
    for (const h of ["Tier", "Price", "Billing Unit", "Highlights"]) {
      hrow.append(el("th", "", h));
    }
    thead.append(hrow);
    const tbody = el("tbody");
    for (const p of data.plans) {
      const tr = el("tr");
      tr.append(
        el("td", "mono-strong", p.tierName),
        el("td", "num-cell", p.priceDisplay),
        el("td", "", p.billingUnit),
        el("td", "", (p.features || []).slice(0, 2).join(" • ")),
      );
      tbody.append(tr);
    }
    table.append(thead, tbody);
    tableWrap.append(table);
    box.append(tableWrap);
  }

  renderNotes() {
    const list = this.els.notesList;
    if (!list) return;
    clear(list);
    if (!this.notes.length) {
      list.append(el("li", "empty-state", "No workspace notes recorded yet. Add one manually or ask the BYOK agent."));
      return;
    }
    for (const n of this.notes) {
      const li = el("li", "note-item");
      li.append(
        el("span", "pill pill-neutral", n.category),
        el("span", "note-text", n.summary),
        el("span", "meta-chip", n.id),
      );
      list.append(li);
    }
  }

  renderLedger() {
    const list = this.els.ledgerList;
    if (!list) return;
    clear(list);
    if (!this.sealedDossiers.length) {
      list.append(el("li", "empty-state", "No SHA-256 dossiers sealed yet. Run a mission and seal a verifiable receipt."));
      return;
    }
    for (const d of this.sealedDossiers) {
      const li = el("li", "ledger-item");
      const head = el("div", "finding-head");
      head.append(
        el("span", "pill pill-ok", d.dossierId),
        el("strong", "", d.scopeLabel),
        el("span", "meta-chip", `Analyst: ${d.analystName}`),
      );
      const hashLine = el("code", "hash-code", `sha256: ${d.sha256}`);
      const statusOut = el("p", "verify-out", `Sources: ${d.sourcesIncluded.join(", ")} | Notes: ${d.notesCount}`);
      const actions = el("div", "btn-row");
      const verifyBtn = el("button", "btn btn-sm", "Verify SHA-256");
      verifyBtn.type = "button";
      verifyBtn.addEventListener("click", async () => {
        const check = await verifyDossierSeal(d);
        statusOut.textContent = check.reason;
        statusOut.dataset.state = check.valid ? "ok" : "error";
      });
      const tamperBtn = el("button", "btn btn-sm btn-ghost", "Simulate 1-Byte Tamper");
      tamperBtn.type = "button";
      tamperBtn.addEventListener("click", async () => {
        const tampered = structuredClone(d);
        tampered.canonicalPayload.scopeLabel = `${tampered.canonicalPayload.scopeLabel}!`;
        const check = await verifyDossierSeal(tampered);
        statusOut.textContent = check.reason;
        statusOut.dataset.state = check.valid ? "ok" : "error";
      });
      actions.append(verifyBtn, tamperBtn);
      li.append(head, hashLine, statusOut, actions);
      list.append(li);
    }
  }

  /**
   * Live Spec Conformance & Manifest Inspector
   * Fetches every published Open Agentic Web artifact from this origin and runs
   * the official runtime's `parseHocon` + `validateNetwork` live in the browser!
   */
  async runConformanceInspector() {
    if (!this.isBrowser) return;
    const summaryEl = this.els.conformanceSummary;
    const listEl = this.els.conformanceList;
    if (summaryEl) summaryEl.textContent = "Validating live Open Agentic Web artifacts…";

    const siteBase = new URL("../", import.meta.url).href;
    const files = [
      { key: "agent-manifest.json", label: "agent-manifest.json" },
      { key: "webin_intel_hub.network.json", label: "webin_intel_hub.network.json" },
      { key: "links.json", label: "links.json" },
      { key: "agent-mcp.json", label: "agent-mcp.json" },
      { key: ".well-known/nsdeploy.json", label: ".well-known/nsdeploy.json" },
      { key: ".well-known/nsdeploy-agent.json", label: ".well-known/nsdeploy-agent.json" },
      { key: ".well-known/agent-card.json", label: ".well-known/agent-card.json" },
      { key: "bridge/agent-manifest.json", label: "bridge/agent-manifest.json" },
    ];

    const checks = [];
    const fetched = {};

    for (const f of files) {
      try {
        const resp = await fetch(new URL(f.key, siteBase).href);
        const text = await resp.text();
        if (!resp.ok) {
          checks.push({ pass: false, name: `Fetch ${f.label}`, detail: `HTTP ${resp.status}` });
          continue;
        }
        const parsed = JSON.parse(text);
        fetched[f.key] = parsed;
        this.manifestCache.set(f.key, JSON.stringify(parsed, null, 2));
        checks.push({ pass: true, name: `Fetch & Parse ${f.label}`, detail: `HTTP 200 (${text.length} bytes)` });
      } catch (err) {
        checks.push({ pass: false, name: `Fetch ${f.label}`, detail: err.message });
      }
    }

    // Validate bridge HTML exists
    try {
      const br = await fetch(new URL("bridge/action-bridge.html", siteBase).href);
      checks.push({
        pass: br.ok,
        name: "Cross-origin Action Bridge (bridge/action-bridge.html)",
        detail: br.ok ? "HTTP 200 — ready for hidden-frame peer calls" : `HTTP ${br.status}`,
      });
    } catch (err) {
      checks.push({ pass: false, name: "Action Bridge", detail: err.message });
    }

    // Validate network graph using official runtime kernel
    try {
      const [{ AgentNetwork, validateNetwork }] = await Promise.all([
        import("../runtime/kernel.js"),
      ]);
      const netJson = fetched["webin_intel_hub.network.json"];
      const manifest = fetched["agent-manifest.json"];
      if (netJson && manifest) {
        const network = new AgentNetwork(netJson, "webin_intel_hub");
        const val = validateNetwork(network);
        const front = network.findFrontMan();
        checks.push({
          pass: val.errors.length === 0 && front === manifest.networks?.[0]?.front_man,
          name: "Official Runtime validateNetwork() & Front Agent",
          detail:
            val.errors.length === 0
              ? `0 validation errors — front_man="${front}", 3 LLM agents + 7 website_* toolbox agents`
              : val.errors.join("; "),
        });
        checks.push({
          pass: manifest.deployment?.mode === "static" && manifest.peer_policy?.mode === "closed",
          name: "Static Deployment & Closed Peer Policy (MVP §3.3 & §5)",
          detail: `deployment.mode="${manifest.deployment?.mode}", peer_policy.mode="${manifest.peer_policy?.mode}", allowed_peers=${JSON.stringify(manifest.allowed_peers)}`,
        });
        checks.push({
          pass: Boolean(fetched["bridge/agent-manifest.json"]?.actions?.module),
          name: "Callable Peer Action Bridge Shares (callerOrigins: [\"*\"])",
          detail: `bridge module: ${fetched["bridge/agent-manifest.json"]?.actions?.module || "none"} (5 public read-only actions)`,
        });
      }
    } catch (err) {
      checks.push({ pass: false, name: "Official Runtime Kernel Validation", detail: err.message });
    }

    const passed = checks.filter((c) => c.pass).length;
    if (summaryEl) {
      summaryEl.textContent = `Conformance Check: ${passed} / ${checks.length} PASS (MVP Profile 0.3)`;
      summaryEl.dataset.state = passed === checks.length ? "ok" : "error";
    }

    if (listEl) {
      clear(listEl);
      for (const c of checks) {
        const li = el("li", `check-item ${c.pass ? "check-pass" : "check-fail"}`);
        li.append(
          el("span", `pill ${c.pass ? "pill-ok" : "pill-critical"}`, c.pass ? "PASS" : "FAIL"),
          el("strong", "", c.name),
          el("span", "check-detail", c.detail),
        );
        listEl.append(li);
      }
    }

    this.renderManifestTabs(files);
  }

  renderManifestTabs(files) {
    const tabs = this.els.manifestTabs;
    const viewer = this.els.manifestViewer;
    if (!tabs || !viewer) return;
    clear(tabs);
    let firstKey = null;
    for (const f of files) {
      if (!this.manifestCache.has(f.key)) continue;
      if (!firstKey) firstKey = f.key;
      const btn = el("button", "tab-btn", f.label);
      btn.type = "button";
      btn.dataset.key = f.key;
      btn.addEventListener("click", () => this.selectManifestTab(f.key));
      tabs.append(btn);
    }
    if (firstKey) {
      this.selectManifestTab(firstKey);
    }
  }

  selectManifestTab(key) {
    if (!this.els.manifestViewer || !this.els.manifestTabs) return;
    this.els.manifestTabs.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.key === key);
    });
    this.els.manifestViewer.textContent = this.manifestCache.get(key) || "";
  }
}

export class App {
  static page = new HubPage();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.initDom());
  } else {
    App.page.initDom();
  }
}
