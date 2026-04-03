export interface StreamChunk {
  type: "text" | "done" | "error";
  text?: string;
  finishReason?: string;
  error?: string;
}

export class StreamParser {
  async *parse(stream: ReadableStream<Uint8Array>): AsyncGenerator<StreamChunk> {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;

          const data = trimmed.slice(6);
          if (data === "[DONE]") {
            yield { type: "done" };
            return;
          }

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta;
            const finishReason = parsed.choices?.[0]?.finish_reason;

            if (delta?.content) {
              yield { type: "text", text: delta.content };
            }
            if (finishReason) {
              yield { type: "done", finishReason };
            }
          } catch {
            yield { type: "error", error: `Failed to parse: ${data}` };
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  static collectText(chunks: StreamChunk[]): string {
    return chunks
      .filter((c) => c.type === "text" && c.text)
      .map((c) => c.text!)
      .join("");
  }
}
