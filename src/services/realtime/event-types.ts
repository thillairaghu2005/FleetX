import { z } from "zod";

export const REALTIME_EVENT_TYPES = [
  "vehicle.location.updated",
  "vehicle.status.changed",
  "vehicle.health.updated",
  "shipment.status.changed",
  "shipment.delayed",
  "dispatch.created",
  "dispatch.assigned",
  "route.deviation.detected",
  "geofence.entered",
  "geofence.exited",
  "maintenance.scheduled",
  "maintenance.completed",
  "fuel.anomaly.detected",
  "incident.created",
  "incident.resolved",
  "notification.created",
  "pod.completed",
] as const;

export type RealtimeEventType = (typeof REALTIME_EVENT_TYPES)[number];

export const realtimeEventSchema = z.object({
  eventId: z.string().min(4),
  eventType: z.enum(REALTIME_EVENT_TYPES),
  entityId: z.string().min(1),
  organizationId: z.string().min(1).default("FX-IN-SOUTH"),
  timestamp: z.string().min(8),
  schemaVersion: z.literal("1.0").default("1.0"),
  simulated: z.boolean().default(true),
  payload: z.record(z.string(), z.unknown()),
});

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;

export type ConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "simulated"
  | "reconnecting"
  | "error";

export interface RealtimeAdapter {
  readonly name: string;
  readonly isSimulated: boolean;
  connect(onEvent: (raw: unknown) => void, onStatus: (s: ConnectionState, reason?: string) => void): void;
  disconnect(): void;
}
