import type { ConnectionState, RealtimeAdapter } from "./event-types";
import { ReconnectPolicy } from "./reconnect-policy";

export class ConnectionManager {
  private state: ConnectionState = "disconnected";
  private lastError: string | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly policy = new ReconnectPolicy();
  private stateListeners = new Set<(state: ConnectionState, error: string | null) => void>();

  constructor(private adapter: RealtimeAdapter) {}

  getState(): { state: ConnectionState; error: string | null; isSimulated: boolean; provider: string } {
    return {
      state: this.state,
      error: this.lastError,
      isSimulated: this.adapter.isSimulated,
      provider: this.adapter.name,
    };
  }

  onStateChange(cb: (state: ConnectionState, error: string | null) => void): () => void {
    this.stateListeners.add(cb);
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  private emitState(state: ConnectionState, error: string | null = null) {
    this.state = state;
    this.lastError = error;
    this.stateListeners.forEach((cb) => cb(state, error));
  }

  connect(onEvent: (raw: unknown) => void): void {
    this.clearTimer();
    this.emitState("connecting");

    this.adapter.connect(onEvent, (nextState, reason) => {
      if (nextState === "connected" || nextState === "simulated") {
        this.policy.reset();
        this.emitState(nextState, reason ?? null);
        return;
      }
      if (nextState === "error" && !this.adapter.isSimulated && this.policy.canRetry()) {
        const delay = this.policy.nextDelayMs();
        this.emitState("reconnecting", reason ?? `Retrying in ${delay}ms`);
        this.retryTimer = setTimeout(() => this.connect(onEvent), delay);
        return;
      }
      this.emitState(nextState, reason ?? null);
    });
  }

  disconnect(): void {
    this.clearTimer();
    this.adapter.disconnect();
    this.policy.reset();
    this.emitState("disconnected", null);
  }

  private clearTimer() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }
}
