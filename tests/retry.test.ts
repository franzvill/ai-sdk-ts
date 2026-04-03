import { describe, it, expect } from "vitest";
import { RetryHandler } from "../src/retry/handler";

describe("RetryHandler", () => {
  it("returns on first success", async () => {
    const handler = new RetryHandler({ maxRetries: 3 });
    let calls = 0;
    const result = await handler.execute(async () => {
      calls++;
      return "ok";
    });
    expect(result).toBe("ok");
    expect(calls).toBe(1);
  });

  it("retries on failure", async () => {
    const handler = new RetryHandler({ maxRetries: 3, initialDelayMs: 1 });
    let calls = 0;
    const result = await handler.execute(async () => {
      calls++;
      if (calls < 3) throw new Error("503 Service Unavailable");
      return "ok";
    });
    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("throws after max retries", async () => {
    const handler = new RetryHandler({ maxRetries: 2, initialDelayMs: 1 });
    await expect(
      handler.execute(async () => {
        throw new Error("500 always fails");
      })
    ).rejects.toThrow("500 always fails");
  });

  it("computes exponential delay", () => {
    const handler = new RetryHandler({ initialDelayMs: 100, backoffMultiplier: 2 });
    expect(handler.computeDelay(0)).toBe(100);
    expect(handler.computeDelay(1)).toBe(200);
    expect(handler.computeDelay(2)).toBe(400);
  });

  it("caps delay at maxDelayMs", () => {
    const handler = new RetryHandler({ initialDelayMs: 100, backoffMultiplier: 10, maxDelayMs: 500 });
    expect(handler.computeDelay(5)).toBe(500);
  });
});
