import {
  realtimeEventSchema,
  type RealtimeEvent,
  type RealtimeEventType,
} from "./event-types";

type EventHandler = (event: RealtimeEvent) => void;

export class RealtimeEventBus {
  private listeners = new Map<RealtimeEventType | "*", Set<EventHandler>>();
  private seenIds = new Set<string>();
  private recentLog: RealtimeEvent[] = [];
  private readonly maxSeen = 500;
  private readonly maxLog = 60;

  publish(raw: unknown): { accepted: boolean; reason?: string; event?: RealtimeEvent } {
    const parsed = realtimeEventSchema.safeParse(raw);
    if (!parsed.success) {
      return { accepted: false, reason: "Schema validation failed" };
    }
    const ev = parsed.data;
    if (this.seenIds.has(ev.eventId)) {
      return { accepted: false, reason: "Duplicate eventId ignored" };
    }

    this.seenIds.add(ev.eventId);
    if (this.seenIds.size > this.maxSeen) {
      const oldest = this.seenIds.values().next().value;
      if (oldest) this.seenIds.delete(oldest);
    }

    this.recentLog.unshift(ev);
    if (this.recentLog.length > this.maxLog) {
      this.recentLog.length = this.maxLog;
    }

    this.listeners.get(ev.eventType)?.forEach((fn) => fn(ev));
    this.listeners.get("*")?.forEach((fn) => fn(ev));

    return { accepted: true, event: ev };
  }

  subscribe(type: RealtimeEventType | "*", handler: EventHandler): () => void {
    const set = this.listeners.get(type) ?? new Set<EventHandler>();
    set.add(handler);
    this.listeners.set(type, set);
    return () => {
      set.delete(handler);
      if (set.size === 0) this.listeners.delete(type);
    };
  }

  getRecentEvents(): RealtimeEvent[] {
    return [...this.recentLog];
  }

  clear(): void {
    this.seenIds.clear();
    this.recentLog = [];
    this.listeners.clear();
  }
}
