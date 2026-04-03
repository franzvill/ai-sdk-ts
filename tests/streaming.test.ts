import { describe, it, expect } from "vitest";
import { StreamParser } from "../src/streaming/parser";

describe("StreamParser", () => {
  it("collects text from chunks", () => {
    const chunks = [
      { type: "text" as const, text: "Hello" },
      { type: "text" as const, text: " world" },
      { type: "done" as const },
    ];
    expect(StreamParser.collectText(chunks)).toBe("Hello world");
  });

  it("ignores non-text chunks", () => {
    const chunks = [
      { type: "text" as const, text: "Hi" },
      { type: "error" as const, error: "oops" },
      { type: "text" as const, text: "!" },
    ];
    expect(StreamParser.collectText(chunks)).toBe("Hi!");
  });

  it("handles empty chunks", () => {
    expect(StreamParser.collectText([])).toBe("");
  });
});
