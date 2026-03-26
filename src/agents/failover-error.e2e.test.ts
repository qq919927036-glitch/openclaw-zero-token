import { describe, expect, it } from "vitest";
import {
  classifyModelError,
  coerceToFailoverError,
  describeFailoverError,
  isTimeoutError,
  resolveFailoverReasonFromError,
} from "./failover-error.js";

describe("failover-error", () => {
  it("infers failover reason from HTTP status", () => {
    expect(resolveFailoverReasonFromError({ status: 402 })).toBe("billing");
    expect(resolveFailoverReasonFromError({ statusCode: "429" })).toBe("rate_limit");
    expect(resolveFailoverReasonFromError({ status: 403 })).toBe("auth");
    expect(resolveFailoverReasonFromError({ status: 408 })).toBe("timeout");
    expect(resolveFailoverReasonFromError({ status: 400 })).toBe("format");
    expect(resolveFailoverReasonFromError({ status: 503 })).toBe("timeout");
  });

  it("infers format errors from error messages", () => {
    expect(
      resolveFailoverReasonFromError({
        message: "invalid request format: messages.1.content.1.tool_use.id",
      }),
    ).toBe("format");
  });

  it("infers timeout from common node error codes", () => {
    expect(resolveFailoverReasonFromError({ code: "ETIMEDOUT" })).toBe("timeout");
    expect(resolveFailoverReasonFromError({ code: "ECONNRESET" })).toBe("timeout");
  });

  it("infers timeout from abort stop-reason messages", () => {
    expect(resolveFailoverReasonFromError({ message: "Unhandled stop reason: abort" })).toBe(
      "timeout",
    );
    expect(resolveFailoverReasonFromError({ message: "stop reason: abort" })).toBe("timeout");
    expect(resolveFailoverReasonFromError({ message: "reason: abort" })).toBe("timeout");
  });

  it("treats AbortError reason=abort as timeout", () => {
    const err = Object.assign(new Error("aborted"), {
      name: "AbortError",
      reason: "reason: abort",
    });
    expect(isTimeoutError(err)).toBe(true);
  });

  it("coerces failover-worthy errors into FailoverError with metadata", () => {
    const err = coerceToFailoverError("credit balance too low", {
      provider: "anthropic",
      model: "claude-opus-4-5",
    });
    expect(err?.name).toBe("FailoverError");
    expect(err?.reason).toBe("billing");
    expect(err?.status).toBe(402);
    expect(err?.provider).toBe("anthropic");
    expect(err?.model).toBe("claude-opus-4-5");
  });

  it("coerces format errors with a 400 status", () => {
    const err = coerceToFailoverError("invalid request format", {
      provider: "google",
      model: "cloud-code-assist",
    });
    expect(err?.reason).toBe("format");
    expect(err?.status).toBe(400);
  });

  it("describes non-Error values consistently", () => {
    const described = describeFailoverError(123);
    expect(described.message).toBe("123");
    expect(described.reason).toBeUndefined();
  });

  it("keeps true rate limits separate from transport failures", () => {
    const rateLimit = classifyModelError("429 too many requests");
    const transport = classifyModelError(
      "521 <!DOCTYPE html><html><head><title>Web server is down</title></head><body>Cloudflare</body></html>",
    );

    expect(rateLimit).toMatchObject({
      class: "rate_limit",
      failoverReason: "rate_limit",
      cooldownDecision: "cooldown",
      profileFailureReason: "rate_limit",
      fallbackEligible: true,
    });
    expect(transport).toMatchObject({
      class: "transport",
      failoverReason: "timeout",
      cooldownDecision: "none",
      fallbackEligible: true,
    });
    expect(transport).not.toHaveProperty("profileFailureReason");
  });

  it("classifies provider transport codes as transport instead of timeout cooldowns", () => {
    const classified = classifyModelError({
      message: "socket hang up",
      code: "ECONNRESET",
    });

    expect(classified).toMatchObject({
      class: "transport",
      failoverReason: "timeout",
      rawCode: "ECONNRESET",
      cooldownDecision: "none",
    });
    expect(classified).not.toHaveProperty("profileFailureReason");
  });

  it("classifies generic provider processing errors as transport without pretending they are rate limits", () => {
    const classified = classifyModelError(
      "An error occurred while processing your request. You can retry your request, or contact us through our help center at help.openai.com if the error persists. Please include the request ID 22b92194-6a64-4988-8306-751d092517bd in your message.",
    );

    expect(classified).toMatchObject({
      class: "transport",
      failoverReason: "timeout",
      rawType: "request_processing_error",
      rawRequestId: "22b92194-6a64-4988-8306-751d092517bd",
      cooldownDecision: "none",
      fallbackEligible: true,
    });
  });
});
