import { getClientEnv } from "@/lib/env";
import { ConnectionManager } from "./connection-manager";
import { RealtimeEventBus } from "./event-bus";
import type { RealtimeAdapter } from "./event-types";
import { MockRealtimeAdapter } from "./adapters/mock-realtime-adapter";
import { WebSocketRealtimeAdapter } from "./adapters/websocket-adapter";
import { SseRealtimeAdapter } from "./adapters/sse-adapter";

function selectAdapter(): RealtimeAdapter {
  const env = getClientEnv();
  if (env.NEXT_PUBLIC_REALTIME_PROVIDER === "websocket" && env.NEXT_PUBLIC_REALTIME_WS_URL) {
    return new WebSocketRealtimeAdapter(env.NEXT_PUBLIC_REALTIME_WS_URL);
  }
  if (env.NEXT_PUBLIC_REALTIME_PROVIDER === "sse" && env.NEXT_PUBLIC_REALTIME_SSE_URL) {
    return new SseRealtimeAdapter(env.NEXT_PUBLIC_REALTIME_SSE_URL);
  }
  return new MockRealtimeAdapter();
}

class FleetRealtimeClient {
  readonly bus = new RealtimeEventBus();
  private manager: ConnectionManager | null = null;

  start() {
    if (!this.manager) {
      this.manager = new ConnectionManager(selectAdapter());
    }
    this.manager.connect((raw) => {
      this.bus.publish(raw);
    });
  }

  stop() {
    this.manager?.disconnect();
  }

  getStatus() {
    if (!this.manager) {
      const adapter = selectAdapter();
      return {
        state: "disconnected" as const,
        error: null,
        isSimulated: adapter.isSimulated,
        provider: adapter.name,
      };
    }
    return this.manager.getState();
  }
}

export const fleetRealtimeClient = new FleetRealtimeClient();
