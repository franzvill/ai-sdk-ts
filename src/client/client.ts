import { MiddlewareChain, type Middleware, type RequestContext } from "../middleware/chain";
import { RetryHandler, type RetryConfig } from "../retry/handler";
import { StreamParser, type StreamChunk } from "../streaming/parser";

export interface AIClientConfig {
  baseUrl: string;
  apiKey: string;
  defaultModel?: string;
  retry?: RetryConfig;
  middleware?: Middleware[];
  defaultHeaders?: Record<string, string>;
}

export interface CompletionOptions {
  model?: string;
  messages: Array<{ role: string; content: string }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  signal?: AbortSignal;
}

export class AIClient {
  private config: AIClientConfig;
  private chain: MiddlewareChain;
  private retryHandler: RetryHandler;

  constructor(config: AIClientConfig) {
    this.config = config;
    this.chain = new MiddlewareChain(config.middleware ?? []);
    this.retryHandler = new RetryHandler(config.retry);
  }

  async complete(options: CompletionOptions): Promise<string> {
    const body = {
      model: options.model ?? this.config.defaultModel ?? "gpt-4o",
      messages: options.messages,
      temperature: options.temperature ?? 0,
      max_tokens: options.maxTokens ?? 1024,
    };

    const ctx: RequestContext = {
      url: `${this.config.baseUrl}/chat/completions`,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.config.defaultHeaders,
      },
      body,
      metadata: {},
    };

    const finalCtx = await this.chain.execute(ctx);

    const response = await this.retryHandler.execute(async () => {
      const res = await fetch(finalCtx.url, {
        method: finalCtx.method,
        headers: finalCtx.headers,
        body: JSON.stringify(finalCtx.body),
        signal: options.signal,
      });
      if (!res.ok) {
        throw new Error(`API error: ${res.status} ${res.statusText}`);
      }
      return res;
    });

    const data = (await response.json()) as Record<string, any>;
    return data.choices?.[0]?.message?.content ?? "";
  }

  async *stream(options: CompletionOptions): AsyncGenerator<StreamChunk> {
    const body = {
      model: options.model ?? this.config.defaultModel ?? "gpt-4o",
      messages: options.messages,
      temperature: options.temperature ?? 0,
      max_tokens: options.maxTokens ?? 1024,
      stream: true,
    };

    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.config.defaultHeaders,
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`API error: ${response.status}`);
    }

    const parser = new StreamParser();
    yield* parser.parse(response.body);
  }
}
