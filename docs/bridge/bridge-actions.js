/**
 * Public read-only actions shared by Webin Agentic Intel Hub with any calling
 * Open Agentic Website through its hidden cross-origin action bridge.
 *
 * Security invariants:
 * - Zero writes or irreversible operations exposed to remote callers.
 * - Zero access to visitor page state, private sly_data vault, or local notes.
 * - All 5 shared reads return strictly public intelligence or deterministic
 *   redacted mcp.json audit output (`callerOrigins: ["*"]`).
 */
import {
  HUB_METADATA,
  fetchLiveDataset,
  scanMcpConfig,
  summarizeAiMcpIntel,
  summarizeKrCorporateSignals,
  summarizeSaasPricing,
} from "../js/intel-core.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getHubStateAction());
    actions.register(BridgeActions.fetchAiMcpIntelAction());
    actions.register(BridgeActions.scanMcpConfigAction());
    actions.register(BridgeActions.fetchKrCorporateSignalsAction());
    actions.register(BridgeActions.fetchSaasPricingAction());
  }

  static getHubStateAction() {
    return {
      name: "get_hub_state",
      description:
        "Read public Webin Agentic Intel Hub capabilities, live free dataset endpoints, MCP gateway details, and partner directory link (Agent Atlas). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        ok: true,
        hub: HUB_METADATA.name,
        provider: HUB_METADATA.provider,
        support: HUB_METADATA.supportEmail,
        specProfile: HUB_METADATA.specProfile,
        mcpEndpoint: HUB_METADATA.mcpEndpoint,
        freeDatasets: Object.keys(HUB_METADATA.freePreviewEndpoints),
        partnerDirectory: HUB_METADATA.partnerDirectory,
        productDocsUrl: HUB_METADATA.productDocsUrl,
        mode: "cross-origin-bridge-read-only",
      }),
    };
  }

  static fetchAiMcpIntelAction() {
    return {
      name: "fetch_ai_mcp_intel",
      description:
        "Fetch live free AI model pricing (450+ catalog summary and top models with USD/1M token rates) and live OSV.dev MCP/AI SDK CVEs from Webin Studio's gateway. Read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: async () => summarizeAiMcpIntel(await fetchLiveDataset("ai-mcp-intel")),
    };
  }

  static scanMcpConfigAction() {
    return {
      name: "scan_mcp_config",
      description:
        "Run deterministic security and context-overhead auditing on a provided mcp.json JSON string directly inside the browser bridge. Redacts any detected secrets before returning findings. Read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["configJson"],
        properties: {
          configJson: {
            type: "string",
            minLength: 2,
            maxLength: 65536,
            description: "The JSON string of an mcp.json or claude_desktop_config.json file.",
          },
        },
      },
      execute: (args) => scanMcpConfig(args.configJson),
    };
  }

  static fetchKrCorporateSignalsAction() {
    return {
      name: "fetch_kr_corporate_signals",
      description:
        "Fetch live grounded Korea KRX/KOSPI index close, Samsung Electronics (005930) KRW valuation, PER/PBR, dividend yield, foreign ownership, and recent KOSCOM disclosures. Read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: async () => summarizeKrCorporateSignals(await fetchLiveDataset("kr-corporate-signals")),
    };
  }

  static fetchSaasPricingAction() {
    return {
      name: "fetch_saas_pricing",
      description:
        "Fetch live grounded GitHub SaaS pricing tiers, billing models, unit USD pricing, feature counts, and SHA-256 page fingerprint from Webin Studio's gateway. Read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: async () => summarizeSaasPricing(await fetchLiveDataset("saas-pricing")),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
