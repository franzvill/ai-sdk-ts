export interface Schema {
  type: string;
  properties?: Record<string, Schema>;
  items?: Schema;
  required?: string[];
  enum?: unknown[];
  description?: string;
}

export interface ParseResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  raw: string;
}

export class StructuredOutput {
  /**
   * Parse a JSON string, returning a typed result.
   */
  static parse<T = unknown>(text: string): ParseResult<T> {
    const cleaned = StructuredOutput.extractJSON(text);
    try {
      const data = JSON.parse(cleaned) as T;
      return { success: true, data, raw: text };
    } catch (e) {
      return { success: false, error: (e as Error).message, raw: text };
    }
  }

  /**
   * Validate parsed data against a schema (basic type checking).
   */
  static validate(data: unknown, schema: Schema): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    StructuredOutput._validate(data, schema, "", errors);
    return { valid: errors.length === 0, errors };
  }

  /**
   * Build a prompt suffix that instructs the LLM to output structured JSON.
   */
  static prompt(schema: Schema): string {
    return `\n\nRespond with valid JSON matching this schema:\n${JSON.stringify(schema, null, 2)}\n\nOutput ONLY the JSON, no other text.`;
  }

  /**
   * Extract JSON from text that may contain markdown code fences.
   */
  static extractJSON(text: string): string {
    const trimmed = text.trim();
    // Remove markdown code fences
    const fenced = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
    if (fenced) return fenced[1].trim();

    // Try to find JSON object or array
    const jsonMatch = trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) return jsonMatch[1];

    return trimmed;
  }

  private static _validate(data: unknown, schema: Schema, path: string, errors: string[]) {
    if (schema.type === "object" && typeof data === "object" && data !== null) {
      const obj = data as Record<string, unknown>;
      for (const req of schema.required ?? []) {
        if (!(req in obj)) {
          errors.push(`${path}.${req} is required`);
        }
      }
      if (schema.properties) {
        for (const [key, propSchema] of Object.entries(schema.properties)) {
          if (key in obj) {
            StructuredOutput._validate(obj[key], propSchema, `${path}.${key}`, errors);
          }
        }
      }
    } else if (schema.type === "array" && Array.isArray(data)) {
      if (schema.items) {
        data.forEach((item, i) => {
          StructuredOutput._validate(item, schema.items!, `${path}[${i}]`, errors);
        });
      }
    } else if (schema.type === "string" && typeof data !== "string") {
      errors.push(`${path} should be string, got ${typeof data}`);
    } else if (schema.type === "number" && typeof data !== "number") {
      errors.push(`${path} should be number, got ${typeof data}`);
    } else if (schema.type === "boolean" && typeof data !== "boolean") {
      errors.push(`${path} should be boolean, got ${typeof data}`);
    }
  }
}
