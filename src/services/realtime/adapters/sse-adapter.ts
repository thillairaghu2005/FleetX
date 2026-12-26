import type { ConnectionState, RealtimeAdapter } from "../event-types";

export class SseRealtimeAdapter implements RealtimeAdapter {
  readonly name = "Server-Sent Events Adapter";
  readonly isSimulated = false;
  private es: EventSource | null = null;

  constructor(private readonly url: string) {}

  connect(
    onEvent: (raw: unknown) => void,
    onStatus: (s: ConnectionState, reason?: string) => void
  ): void {
    if (!this.url) {
      onStatus("error", "SSE URL not configured (NEXT_PUBLIC_REALTIME_SSE_URL)");
      return;
    }
    try {
      this.es = new EventSource(this.url);
      this.es.onopen = () => onStatus("connected");
      this.es.onmessage = (msg) => {
        try {
          onEvent(JSON.parse(String(msg.data)));
        } catch {
          // Malformed JSON ignored safely
        }
      };
      this.es.onerror = () => onStatus("error", "SSE stream interrupted");
    } catch (err) {
      onStatus("error", err instanceof Error ? err.message : "Failed to open EventSource");
    }
  }

  disconnect(): void {
    if (this.es) {
      this.es.close();
      this.es = null;
    }
  }
}
