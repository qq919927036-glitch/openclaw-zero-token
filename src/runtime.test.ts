import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultRuntime } from "./runtime.js";

describe("runtime stdout routing", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.OPENCLAW_JSON_STDOUT;
    delete process.env.OPENCLAW_TEST_RUNTIME_LOG;
  });

  it("writes runtime.log directly to stdout in json stdout mode", () => {
    process.env.OPENCLAW_JSON_STDOUT = "1";
    process.env.OPENCLAW_TEST_RUNTIME_LOG = "1";

    const stdoutSpy = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    defaultRuntime.log('{"ok":true}');

    expect(stdoutSpy).toHaveBeenCalledWith('{"ok":true}\n');
    expect(consoleSpy).not.toHaveBeenCalled();
  });

  it("writes runtime.error directly to stderr in json stdout mode", () => {
    process.env.OPENCLAW_JSON_STDOUT = "1";
    process.env.OPENCLAW_TEST_RUNTIME_LOG = "1";

    const stderrSpy = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    defaultRuntime.error("boom");

    expect(stderrSpy).toHaveBeenCalledWith("boom\n");
    expect(consoleSpy).not.toHaveBeenCalled();
  });
});
