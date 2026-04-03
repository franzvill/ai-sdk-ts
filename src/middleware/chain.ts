export interface RequestContext {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
  metadata: Record<string, unknown>;
}

export type Middleware = (
  ctx: RequestContext,
  next: () => Promise<RequestContext>
) => Promise<RequestContext>;

export class MiddlewareChain {
  private middlewares: Middleware[];

  constructor(middlewares: Middleware[] = []) {
    this.middlewares = middlewares;
  }

  add(middleware: Middleware): void {
    this.middlewares.push(middleware);
  }

  async execute(ctx: RequestContext): Promise<RequestContext> {
    let index = 0;

    const next = async (): Promise<RequestContext> => {
      if (index >= this.middlewares.length) {
        return ctx;
      }
      const mw = this.middlewares[index++];
      return mw(ctx, next);
    };

    return next();
  }

  get size(): number {
    return this.middlewares.length;
  }
}

// Built-in middleware: adds a header
export function headerMiddleware(
  key: string,
  value: string
): Middleware {
  return async (ctx, next) => {
    ctx.headers[key] = value;
    return next();
  };
}

// Built-in middleware: logs requests
export function loggingMiddleware(
  logger: (msg: string) => void = console.log
): Middleware {
  return async (ctx, next) => {
    logger(`[ai-sdk] ${ctx.method} ${ctx.url}`);
    const start = Date.now();
    const result = await next();
    logger(`[ai-sdk] completed in ${Date.now() - start}ms`);
    return result;
  };
}
