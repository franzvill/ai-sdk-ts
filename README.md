# ai-sdk-ts

**TypeScript SDK for building AI features — streaming helpers, structured output parsing, exponential retry, and middleware.**

The primitives you need when building AI-powered applications: stream parsing, JSON extraction from LLM output, retry with backoff, and a composable middleware chain.

## Features

- **AI Client** — Unified client with completion and streaming methods
- **Stream Parser** — Parse SSE streams into typed chunks with text collection
- **Structured Output** — Extract and validate JSON from LLM responses, even with markdown wrapping
- **Retry Handler** — Exponential backoff with configurable max retries, delay caps, and retryable status codes
- **Middleware Chain** — Composable request pipeline for headers, logging, auth, and custom transforms
- **Type-Safe** — Full TypeScript with strict mode, declarations, and source maps

## Installation

```bash
npm install ai-sdk-ts
```

## Quick Start

### Structured Output

```typescript
import { StructuredOutput } from "ai-sdk-ts";

// Parse JSON from LLM responses (handles markdown fences, mixed text)
const result = StructuredOutput.parse('```json\n{"name": "Alice", "age": 30}\n```');
// result.success → true, result.data → { name: "Alice", age: 30 }

// Validate against a schema
const { valid, errors } = StructuredOutput.validate(result.data, {
  type: "object",
  required: ["name", "age"],
  properties: {
    name: { type: "string" },
    age: { type: "number" },
  },
});

// Generate a prompt suffix for structured responses
const suffix = StructuredOutput.prompt(schema);
// → "\n\nRespond with valid JSON matching this schema:\n..."
```

### Retry with Backoff

```typescript
import { RetryHandler } from "ai-sdk-ts";

const retry = new RetryHandler({
  maxRetries: 3,
  initialDelayMs: 1000,
  backoffMultiplier: 2,
  maxDelayMs: 30000,
  retryableStatuses: [429, 500, 502, 503],
});

const response = await retry.execute(async () => {
  const res = await fetch("https://api.openai.com/v1/...");
  if (!res.ok) throw new Error(`${res.status}`);
  return res;
});
```

### Middleware

```typescript
import { AIClient, headerMiddleware, loggingMiddleware } from "ai-sdk-ts";

const client = new AIClient({
  baseUrl: "https://api.openai.com/v1",
  apiKey: "sk-...",
  middleware: [
    headerMiddleware("X-Request-ID", crypto.randomUUID()),
    loggingMiddleware(console.log),
  ],
  retry: { maxRetries: 2 },
});

const response = await client.complete({
  messages: [{ role: "user", content: "Hello" }],
});
```

### Streaming

```typescript
import { AIClient } from "ai-sdk-ts";

const client = new AIClient({
  baseUrl: "https://api.openai.com/v1",
  apiKey: "sk-...",
  defaultHeaders: { Authorization: "Bearer sk-..." },
});

for await (const chunk of client.stream({
  messages: [{ role: "user", content: "Tell me a story" }],
})) {
  if (chunk.type === "text") process.stdout.write(chunk.text!);
}
```

## Architecture

```
ai-sdk-ts/
├── src/
│   ├── client/
│   │   └── client.ts        # AIClient (complete + stream)
│   ├── streaming/
│   │   └── parser.ts        # SSE stream parser
│   ├── structured/
│   │   └── output.ts        # JSON extraction, validation, prompt generation
│   ├── retry/
│   │   └── handler.ts       # Exponential backoff retry
│   ├── middleware/
│   │   └── chain.ts         # Composable middleware + built-in helpers
│   └── index.ts             # Public API
└── tests/
    ├── structured.test.ts
    ├── retry.test.ts
    ├── middleware.test.ts
    └── streaming.test.ts
```

## License

MIT — see [LICENSE](LICENSE).
