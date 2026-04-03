import { describe, it, expect } from "vitest";
import { StructuredOutput } from "../src/structured/output";

describe("StructuredOutput", () => {
  it("parses valid JSON", () => {
    const result = StructuredOutput.parse('{"name": "Alice", "age": 30}');
    expect(result.success).toBe(true);
    expect((result.data as any).name).toBe("Alice");
  });

  it("handles invalid JSON", () => {
    const result = StructuredOutput.parse("not json");
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("extracts JSON from markdown", () => {
    const text = '```json\n{"key": "value"}\n```';
    const result = StructuredOutput.parse(text);
    expect(result.success).toBe(true);
    expect((result.data as any).key).toBe("value");
  });

  it("extracts JSON from mixed text", () => {
    const text = 'Here is the result: {"answer": 42} as requested.';
    const result = StructuredOutput.parse(text);
    expect(result.success).toBe(true);
    expect((result.data as any).answer).toBe(42);
  });

  it("validates correct schema", () => {
    const data = { name: "Alice", age: 30 };
    const schema = {
      type: "object" as const,
      properties: {
        name: { type: "string" as const },
        age: { type: "number" as const },
      },
      required: ["name", "age"],
    };
    const result = StructuredOutput.validate(data, schema);
    expect(result.valid).toBe(true);
  });

  it("catches missing required fields", () => {
    const data = { name: "Alice" };
    const schema = {
      type: "object" as const,
      required: ["name", "age"],
    };
    const result = StructuredOutput.validate(data, schema);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(".age is required");
  });

  it("catches type mismatches", () => {
    const data = { age: "thirty" };
    const schema = {
      type: "object" as const,
      properties: { age: { type: "number" as const } },
    };
    const result = StructuredOutput.validate(data, schema);
    expect(result.valid).toBe(false);
  });

  it("generates prompt suffix", () => {
    const schema = { type: "object" as const, properties: { name: { type: "string" as const } } };
    const prompt = StructuredOutput.prompt(schema);
    expect(prompt).toContain("JSON");
    expect(prompt).toContain("name");
  });
});
