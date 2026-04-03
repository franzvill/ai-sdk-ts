import { describe, it, expect } from "vitest";
import {
  MiddlewareChain,
  headerMiddleware,
  type RequestContext,
} from "../src/middleware/chain";

describe("MiddlewareChain", () => {
  const baseCtx: RequestContext = {
    url: "https://api.example.com/v1/chat",
    method: "POST",
    headers: {},
    body: {},
    metadata: {},
  };

  it("executes without middleware", async () => {
    const chain = new MiddlewareChain();
    const result = await chain.execute({ ...baseCtx });
    expect(result.url).toBe(baseCtx.url);
  });

  it("applies header middleware", async () => {
    const chain = new MiddlewareChain([headerMiddleware("X-Custom", "value")]);
    const result = await chain.execute({ ...baseCtx, headers: {} });
    expect(result.headers["X-Custom"]).toBe("value");
  });

  it("chains multiple middleware", async () => {
    const chain = new MiddlewareChain([
      headerMiddleware("X-First", "1"),
      headerMiddleware("X-Second", "2"),
    ]);
    const result = await chain.execute({ ...baseCtx, headers: {} });
    expect(result.headers["X-First"]).toBe("1");
    expect(result.headers["X-Second"]).toBe("2");
  });

  it("tracks size", () => {
    const chain = new MiddlewareChain();
    expect(chain.size).toBe(0);
    chain.add(headerMiddleware("X-Test", "v"));
    expect(chain.size).toBe(1);
  });
});
