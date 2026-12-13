/**
 * Page-local Open Agentic Web Site Actions (`website_*` tools).
 * Loaded by the official browser runtime via `agent-manifest.json` -> `actions.module`.
 *
 * Wraps the exact shared methods on `App.page` in `./js/app.js` so manual UI
 * interactions and the 3-agent Neuro SAN network share one deterministic state model.
 */
import { App } from "./js/app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getHubStateAction());
    actions.register(SiteActions.fetchAiMcpIntelAction());
    actions.register(SiteActions.scanMcpConfigAction());
    actions.register(SiteActions.fetchKrCorporateSignalsAction());
    actions.register(SiteActions.fetchSaasPricingAction());
    actions.register(SiteActions.saveAuditNoteAction());
    actions.register(SiteActions.sealAuditDossierAction());
  }

  static getHubStateAction() {
    return {
      name: "get_hub_state",
      description:
        "Read the current Webin Agentic Intel Hub state: public capabilities, MCP gateway URLs, partner directory link (Agent Atlas), current workspace version, staged audit notes, latest scan/live intel summaries, and sealed dossier count. Call it before answering about workspace state or before sealing a dossier, and again in each turn that needs the latest version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static fetchAiMcpIntelAction() {
    return {
      name: "fetch_ai_mcp_intel",
      description:
        "Fetch live free AI model pricing (450+ model catalog stats, top models with USD/1M token rates) and live OSV.dev MCP/AI SDK CVEs from Webin Studio's live MCP gateway, and store the grounded summary in the page workspace. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.fetchAiMcpIntel(),
    };
  }

  static scanMcpConfigAction() {
    return {
      name: "scan_mcp_config",
      description:
        "Audit an mcp.json configuration string deterministically inside the browser for hardcoded secrets (redacted in-memory), unpinned npx packages, cleartext HTTP URLs, shell wrappers, root filesystem mounts, and token bloat. If configJson is omitted, scans the mcp.json currently loaded in the page editor. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          configJson: {
            type: "string",
            minLength: 2,
            maxLength: 65536,
            description: "Optional mcp.json JSON text to audit; leave empty to scan the config in the page editor.",
          },
        },
      },
      execute: (args) => App.page.scanMcpConfig(args?.configJson),
    };
  }

  static fetchKrCorporateSignalsAction() {
    return {
      name: "fetch_kr_corporate_signals",
      description:
        "Fetch live grounded Korea KRX/KOSPI index close, Samsung Electronics (005930) KRW valuation, PER/PBR, dividend yield, foreign ownership, and recent KOSCOM corporate disclosures from Webin Studio's live MCP gateway. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.fetchKrCorporateSignals(),
    };
  }

  static fetchSaasPricingAction() {
    return {
      name: "fetch_saas_pricing",
      description:
        "Fetch live grounded GitHub SaaS pricing tiers, billing models, unit USD pricing, feature counts, and SHA-256 page fingerprint from Webin Studio's live MCP gateway. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.fetchSaasPricing(),
    };
  }

  static saveAuditNoteAction() {
    return {
      name: "save_audit_note",
      description:
        "Call it only when the visitor asks. Add a grounded due-diligence note to the visible workspace brief on this page and increment the workspace version. Returns the updated note list and new version, or ok false with a reason. Does not seal a dossier.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "summary"],
        properties: {
          category: {
            type: "string",
            enum: ["mcp-security", "ai-finops", "krx-signals", "saas-pricing", "general"],
            description: "Due-diligence category for the note.",
          },
          summary: {
            type: "string",
            minLength: 4,
            maxLength: 280,
            description: "Concise grounded finding to record in the workspace brief.",
          },
        },
      },
      execute: (args) => App.page.addAuditNote(args.category, args.summary),
    };
  }

  static sealAuditDossierAction() {
    return {
      name: "seal_audit_dossier",
      description:
        "Seal the current grounded due-diligence findings and workspace notes into an immutable Web Crypto SHA-256 Audit Dossier Receipt in the local ledger. First ask for analystName if not given. In the turn you call it, first call website_get_hub_state and wait for its result so you pass the latest expectedVersion. The browser asks the visitor to confirm before sealing. Any private project_codename or monthly_budget_usd stays in private sly_data and never reaches the model.",
      effect: "irreversible",
      slyData: {
        reads: ["project_codename", "monthly_budget_usd"],
        writes: ["dossier_sha256"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["analystName", "scopeLabel", "expectedVersion"],
        properties: {
          analystName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Analyst or reviewer name provided by the visitor.",
          },
          scopeLabel: {
            type: "string",
            minLength: 2,
            maxLength: 120,
            description: "Short label describing the due-diligence scope being sealed.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Latest workspace version from website_get_hub_state or website_save_audit_note in this turn.",
          },
        },
      },
      execute: (args, context) => App.page.sealAuditDossier(args, context?.slyData || {}),
    };
  }
}

export const registerActions = SiteActions.registerActions;
