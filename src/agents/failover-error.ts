import { readErrorName } from "../infra/errors.js";
import {
  classifyFailoverReason,
  classifyFailoverReasonFromHttpStatus,
  classifyModelErrorMessage,
  isTimeoutErrorMessage,
} from "./pi-embedded-helpers/errors.js";
import type { FailoverReason, ModelErrorClassification } from "./pi-embedded-helpers/types.js";

const ABORT_TIMEOUT_RE = /request was aborted|request aborted/i;
const TRANSPORT_ERROR_CODES = new Set([
  "ECONNABORTED",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETDOWN",
  "ENETRESET",
  "ENETUNREACH",
  "ENOTFOUND",
  "EPIPE",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
]);

export class FailoverError extends Error {
  readonly reason: FailoverReason;
  readonly provider?: string;
  readonly model?: string;
  readonly profileId?: string;
  readonly status?: number;
  readonly code?: string;
  readonly classification?: ModelErrorClassification;

  constructor(
    message: string,
    params: {
      reason: FailoverReason;
      provider?: string;
      model?: string;
      profileId?: string;
      status?: number;
      code?: string;
      classification?: ModelErrorClassification;
      cause?: unknown;
    },
  ) {
    super(message, { cause: params.cause });
    this.name = "FailoverError";
    this.reason = params.reason;
    this.provider = params.provider;
    this.model = params.model;
    this.profileId = params.profileId;
    this.status = params.status;
    this.code = params.code;
    this.classification = params.classification;
  }
}

export function isFailoverError(err: unknown): err is FailoverError {
  return err instanceof FailoverError;
}

export function resolveFailoverStatus(reason: FailoverReason): number | undefined {
  switch (reason) {
    case "billing":
      return 402;
    case "rate_limit":
      return 429;
    case "overloaded":
      return 503;
    case "auth":
      return 401;
    case "auth_permanent":
      return 403;
    case "timeout":
      return 408;
    case "format":
      return 400;
    case "model_not_found":
      return 404;
    case "session_expired":
      return 410; // Gone - session no longer exists
    default:
      return undefined;
  }
}

function getStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== "object") {
    return undefined;
  }
  const candidate =
    (err as { status?: unknown; statusCode?: unknown }).status ??
    (err as { statusCode?: unknown }).statusCode;
  if (typeof candidate === "number") {
    return candidate;
  }
  if (typeof candidate === "string" && /^\d+$/.test(candidate)) {
    return Number(candidate);
  }
  return undefined;
}

function getErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== "object") {
    return undefined;
  }
  const candidate = (err as { code?: unknown }).code;
  if (typeof candidate !== "string") {
    return undefined;
  }
  const trimmed = candidate.trim();
  return trimmed ? trimmed : undefined;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (typeof err === "string") {
    return err;
  }
  if (typeof err === "number" || typeof err === "boolean" || typeof err === "bigint") {
    return String(err);
  }
  if (typeof err === "symbol") {
    return err.description ?? "";
  }
  if (err && typeof err === "object") {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string") {
      return message;
    }
  }
  return "";
}

function hasTimeoutHint(err: unknown): boolean {
  if (!err) {
    return false;
  }
  if (readErrorName(err) === "TimeoutError") {
    return true;
  }
  const message = getErrorMessage(err);
  return Boolean(message && isTimeoutErrorMessage(message));
}

export function classifyModelError(err: unknown): ModelErrorClassification | null {
  if (isFailoverError(err)) {
    return err.classification ?? classifyModelErrorMessage(err.message);
  }

  const message = getErrorMessage(err);
  const status = getStatusCode(err);
  const code = getErrorCode(err);
  const normalizedCode = code?.toUpperCase();

  if (status === 402) {
    return {
      class: "billing",
      failoverReason: "billing",
      rawMessage: message || "HTTP 402",
      rawStatus: status,
      rawCode: code,
      evidence: "http_status",
      cooldownDecision: "disable",
      profileFailureReason: "billing",
      fallbackEligible: true,
    };
  }
  if (status === 429) {
    return {
      class: "rate_limit",
      failoverReason: "rate_limit",
      rawMessage: message || "HTTP 429",
      rawStatus: status,
      rawCode: code,
      evidence: "http_status",
      cooldownDecision: "cooldown",
      profileFailureReason: "rate_limit",
      fallbackEligible: true,
    };
  }
  if (status === 401 || status === 403) {
    return {
      class: "auth",
      failoverReason: "auth",
      rawMessage: message || `HTTP ${status}`,
      rawStatus: status,
      rawCode: code,
      evidence: "http_status",
      cooldownDecision: "cooldown",
      profileFailureReason: "auth",
      fallbackEligible: true,
    };
  }
  if (status === 408) {
    return {
      class: "timeout",
      failoverReason: "timeout",
      rawMessage: message || "HTTP 408",
      rawStatus: status,
      rawCode: code,
      evidence: "http_status",
      cooldownDecision: "cooldown",
      profileFailureReason: "timeout",
      fallbackEligible: true,
    };
  }
  if (status === 400) {
    return {
      class: "format",
      failoverReason: "format",
      rawMessage: message || "HTTP 400",
      rawStatus: status,
      rawCode: code,
      evidence: "http_status",
      cooldownDecision: "none",
      fallbackEligible: true,
    };
  }
  if (status === 529 || status === 500 || status === 502 || status === 503) {
    return (
      classifyModelErrorMessage(`${status}${message ? ` ${message}` : ""}`) ?? {
        class: status === 529 ? "overloaded" : "transport",
        failoverReason: "timeout",
        rawMessage: message || `HTTP ${status}`,
        rawStatus: status,
        rawCode: code,
        evidence: "http_status",
        cooldownDecision: "none",
        fallbackEligible: true,
      }
    );
  }

  if (normalizedCode && TRANSPORT_ERROR_CODES.has(normalizedCode)) {
    return {
      class: "transport",
      failoverReason: "timeout",
      rawMessage: message || normalizedCode,
      rawStatus: status,
      rawCode: normalizedCode,
      evidence: "error_code",
      cooldownDecision: "none",
      fallbackEligible: true,
    };
  }

  if (normalizedCode === "ETIMEDOUT" || normalizedCode === "ESOCKETTIMEDOUT") {
    return {
      class: "timeout",
      failoverReason: "timeout",
      rawMessage: message || normalizedCode,
      rawStatus: status,
      rawCode: normalizedCode,
      evidence: "error_code",
      cooldownDecision: "cooldown",
      profileFailureReason: "timeout",
      fallbackEligible: true,
    };
  }

  if (isTimeoutError(err)) {
    return {
      class: "timeout",
      failoverReason: "timeout",
      rawMessage: message || "timeout",
      rawStatus: status,
      rawCode: code,
      evidence: "unknown",
      cooldownDecision: "cooldown",
      profileFailureReason: "timeout",
      fallbackEligible: true,
    };
  }

  if (!message) {
    return null;
  }
  const fromMessage = classifyModelErrorMessage(message);
  if (!fromMessage) {
    return null;
  }
  return {
    ...fromMessage,
    rawStatus: fromMessage.rawStatus ?? status,
    rawCode: fromMessage.rawCode ?? code,
  };
}

export function isTimeoutError(err: unknown): boolean {
  if (hasTimeoutHint(err)) {
    return true;
  }
  if (!err || typeof err !== "object") {
    return false;
  }
  if (readErrorName(err) !== "AbortError") {
    return false;
  }
  const message = getErrorMessage(err);
  if (message && ABORT_TIMEOUT_RE.test(message)) {
    return true;
  }
  const cause = "cause" in err ? (err as { cause?: unknown }).cause : undefined;
  const reason = "reason" in err ? (err as { reason?: unknown }).reason : undefined;
  return hasTimeoutHint(cause) || hasTimeoutHint(reason);
}

export function resolveFailoverReasonFromError(err: unknown): FailoverReason | null {
  if (isFailoverError(err)) {
    return err.reason;
  }

  const status = getStatusCode(err);
  const message = getErrorMessage(err);
  const statusReason = classifyFailoverReasonFromHttpStatus(status, message);
  if (statusReason) {
    return statusReason;
  }

  const code = (getErrorCode(err) ?? "").toUpperCase();
  if (
    [
      "ETIMEDOUT",
      "ESOCKETTIMEDOUT",
      "ECONNRESET",
      "ECONNABORTED",
      "ECONNREFUSED",
      "ENETUNREACH",
      "EHOSTUNREACH",
      "ENETRESET",
      "EAI_AGAIN",
    ].includes(code)
  ) {
    return "timeout";
  }
  if (isTimeoutError(err)) {
    return "timeout";
  }
  if (!message) {
    return null;
  }
  return classifyFailoverReason(message);
}

export function describeFailoverError(err: unknown): {
  message: string;
  reason?: FailoverReason;
  status?: number;
  code?: string;
  classification?: ModelErrorClassification;
} {
  if (isFailoverError(err)) {
    return {
      message: err.message,
      reason: err.reason,
      status: err.classification?.rawStatus ?? err.status,
      code: err.classification?.rawCode ?? err.code,
      classification: err.classification,
    };
  }
  const message = getErrorMessage(err) || String(err);
  const classification = classifyModelError(err) ?? undefined;
  return {
    message,
    reason: classification?.failoverReason ?? undefined,
    status: classification?.rawStatus ?? getStatusCode(err),
    code: classification?.rawCode ?? getErrorCode(err),
    classification,
  };
}

export function coerceToFailoverError(
  err: unknown,
  context?: {
    provider?: string;
    model?: string;
    profileId?: string;
  },
): FailoverError | null {
  if (isFailoverError(err)) {
    return err;
  }
  const classification = classifyModelError(err);
  if (!classification) {
    return null;
  }

  const message = getErrorMessage(err) || String(err);
  const status =
    classification.rawStatus ??
    getStatusCode(err) ??
    resolveFailoverStatus(classification.failoverReason);
  const code = classification.rawCode ?? getErrorCode(err);

  return new FailoverError(message, {
    reason: classification.failoverReason,
    provider: context?.provider,
    model: context?.model,
    profileId: context?.profileId,
    status,
    code,
    classification,
    cause: err instanceof Error ? err : undefined,
  });
}
