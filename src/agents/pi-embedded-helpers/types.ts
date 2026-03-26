export type EmbeddedContextFile = { path: string; content: string };

export type FailoverReason =
  | "auth"
  | "auth_permanent"
  | "format"
  | "rate_limit"
  | "overloaded"
  | "billing"
  | "timeout"
  | "model_not_found"
  | "session_expired"
  | "unknown";

export type ModelErrorClass =
  | "auth"
  | "billing"
  | "format"
  | "overloaded"
  | "rate_limit"
  | "timeout"
  | "transport"
  | "unknown";

export type ModelErrorEvidence =
  | "http_status"
  | "error_code"
  | "message_pattern"
  | "api_payload"
  | "unknown";

export type ModelErrorClassification = {
  class: ModelErrorClass;
  failoverReason: FailoverReason;
  rawMessage: string;
  rawStatus?: number;
  rawCode?: string;
  rawType?: string;
  rawRequestId?: string;
  evidence: ModelErrorEvidence;
  cooldownDecision: "none" | "cooldown" | "disable";
  profileFailureReason?: FailoverReason;
  fallbackEligible: boolean;
};
