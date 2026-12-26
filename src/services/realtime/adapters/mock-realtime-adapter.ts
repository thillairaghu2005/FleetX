import type { ConnectionState, RealtimeAdapter } from "../event-types";
import { useFleetStore } from "@/stores/fleet-store";

// Emits validated simulated events sourced from the active FleetX Zustand simulation state
export class MockRealtimeAdapter implements RealtimeAdapter {
  readonly name = "Mock Simulation Adapter";
  readonly isSimulated = true;
  private timer: ReturnType<typeof setInterval> | null = null;
  private seq = 0;

  connect(
    onEvent: (raw: unknown) => void,
    onStatus: (s: ConnectionState, reason?: string) => void
  ): void {
    this.disconnect();
    onStatus("simulated", "Connected to local deterministic demo simulation");
    this.timer = setInterval(() => {
      const state = useFleetStore.getState();
      if (!state.simulationRunning) return;
      const moving = state.vehicles.filter((v) => v.status === "In Transit");
      if (moving.length === 0) return;
      const v = moving[this.seq % moving.length];
      this.seq += 1;

      onEvent({
        eventId: `SIM-${Date.now()}-${this.seq}`,
        eventType: "vehicle.location.updated",
        entityId: v.id,
        organizationId: state.settings.organizationCode,
        timestamp: new Date().toISOString(),
        schemaVersion: "1.0",
        simulated: true,
        payload: {
          registrationNumber: v.registrationNumber,
          coordinates: v.coordinates,
          speedKmh: v.speedKmh,
          routeProgress: v.routeProgress,
        },
      });
    }, 3000);
  }

  disconnect(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
