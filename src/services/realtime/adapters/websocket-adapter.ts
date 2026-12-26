import type { ConnectionState, RealtimeAdapter } from "../event-types";

export class WebSocketRealtimeAdapter implements RealtimeAdapter {
  readonly name = "WebSocket Adapter";
  readonly isSimulated = false;
  private ws: WebSocket | null = null;

  constructor(private readonly url: string) {}

  connect(
    onEvent: (raw: unknown) => void,
    onStatus: (s: ConnectionState, reason?: string) => void
  ): void {
    if (!this.url) {
      onStatus("error", "WebSocket URL not configured (NEXT_PUBLIC_REALTIME_WS_URL)");
      return;
    }
    try {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => onStatus("connected");
      this.ws.onmessage = (msg) => {
        try {
          onEvent(JSON.parse(String(msg.data)));
        } catch {
          // Malformed JSON ignored safely
        }
      };
      this.ws.onerror = () => onStatus("error", "WebSocket transport error");
      this.ws.onclose = () => onStatus("disconnected", "WebSocket closed");
    } catch (err) {
      onStatus("error", err instanceof Error ? err.message : "Failed to initialize WebSocket");
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
