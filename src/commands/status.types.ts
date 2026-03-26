import type {
  SessionModelFailureSignal,
  SessionModelRecoverySignal,
} from "../config/sessions/types.js";
import type { ModelErrorClass } from "../agents/pi-embedded-helpers.js";
import type { ChannelId } from "../channels/plugins/types.js";

export type SessionStatus = {
  agentId?: string;
  key: string;
  kind: "direct" | "group" | "global" | "unknown";
  sessionId?: string;
  updatedAt: number | null;
  age: number | null;
  thinkingLevel?: string;
  verboseLevel?: string;
  reasoningLevel?: string;
  elevatedLevel?: string;
  systemSent?: boolean;
  abortedLastRun?: boolean;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens: number | null;
  totalTokensFresh: boolean;
  cacheRead?: number;
  cacheWrite?: number;
  remainingTokens: number | null;
  percentUsed: number | null;
  model: string | null;
  contextTokens: number | null;
  lastModelRecoverySignal?: SessionModelRecoverySignal;
  lastModelFailureSignal?: SessionModelFailureSignal;
  flags: string[];
};

export type HeartbeatStatus = {
  agentId: string;
  enabled: boolean;
  every: string;
  everyMs: number | null;
};

export type StatusSummary = {
  linkChannel?: {
    id: ChannelId;
    label: string;
    linked: boolean;
    authAgeMs: number | null;
  };
  heartbeat: {
    defaultAgentId: string;
    agents: HeartbeatStatus[];
  };
  channelSummary: string[];
  queuedSystemEvents: string[];
  modelRecovery: {
    recentWindowMs: number;
    recoverablePrimaryCooldownRecentCount: number;
    latestRecoverablePrimaryCooldown?: {
      at: number;
      sessionKey: string;
      agentId?: string;
      primaryRef: string;
      fallbackRef: string;
    };
  };
  modelFailover: {
    recentWindowMs: number;
    recentCount: number;
    byClass: Array<{ key: ModelErrorClass; count: number }>;
    latest?: {
      at: number;
      sessionKey: string;
      agentId?: string;
      normalizedClass: ModelErrorClass;
      normalizedReason: string;
      cooldownDecision: "none" | "cooldown" | "disable";
      fallbackEligible: boolean;
      rawStatus?: number;
      rawCode?: string;
      rawType?: string;
      rawRequestId?: string;
      primaryRef: string;
      failedRef: string;
      finalRef?: string;
    };
  };
  sessions: {
    paths: string[];
    count: number;
    defaults: { model: string | null; contextTokens: number | null };
    recent: SessionStatus[];
    byAgent: Array<{
      agentId: string;
      path: string;
      count: number;
      recent: SessionStatus[];
    }>;
  };
};
