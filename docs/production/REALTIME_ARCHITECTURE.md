# FleetX — Real-Time Event Architecture

## Design Overview (`src/services/realtime/`)

FleetX decouples UI components from transport specifics via a typed event bus and interchangeable transport adapters:

- **`event-types.ts`**: Zod-validated schemas for all 17 domain events (`vehicle.location.updated`, `vehicle.status.changed`, `vehicle.health.updated`, `shipment.status.changed`, `shipment.delayed`, `dispatch.created`, `dispatch.assigned`, `route.deviation.detected`, `geofence.entered`, `geofence.exited`, `maintenance.scheduled`, `maintenance.completed`, `fuel.anomaly.detected`, `incident.created`, `incident.resolved`, `notification.created`, `pod.completed`) carrying `eventId`, `eventType`, `entityId`, `organizationId`, `timestamp`, `schemaVersion`, `simulated`, and `payload`.
- **`event-bus.ts`**: Runtime validation via `realtimeEventSchema`, bounded `eventId` deduplication (`maxSeen = 500`), chronological event log, and clean unsubscribe callbacks.
- **`reconnect-policy.ts` & `connection-manager.ts`**: Exponential backoff with jitter, max retry cap, state transitions (`disconnected`, `connecting`, `connected`, `simulated`, `reconnecting`, `error`), and clean timer teardown.
- **Adapters:**
  - `MockRealtimeAdapter` (`adapters/mock-realtime-adapter.ts`): Reads live simulation state and emits explicitly labeled `simulated: true` events.
  - `WebSocketRealtimeAdapter` & `SseRealtimeAdapter`: Ready for production WS/SSE endpoints configured via `NEXT_PUBLIC_REALTIME_WS_URL` / `NEXT_PUBLIC_REALTIME_SSE_URL`; report explicit error state when unconfigured rather than faking connectivity.
