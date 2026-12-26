"use client";

import { create } from "zustand";
import { useFleetStore } from "./fleet-store";

export type DriverTripStep =
  | "Assigned"
  | "Accepted"
  | "Trip Started"
  | "Arrived at Pickup"
  | "Shipment Picked Up"
  | "In Transit"
  | "Arrived at Destination"
  | "Delivery Confirmation"
  | "Completed";

export const DRIVER_TRIP_SEQUENCE: DriverTripStep[] = [
  "Assigned",
  "Accepted",
  "Trip Started",
  "Arrived at Pickup",
  "Shipment Picked Up",
  "In Transit",
  "Arrived at Destination",
  "Delivery Confirmation",
  "Completed",
];

export type QueueItemStatus = "queued" | "syncing" | "synced" | "failed";

export interface OfflineMutation {
  id: string;
  idempotencyKey: string;
  actionType: "trip_status" | "pod_capture" | "incident_report";
  summary: string;
  payload: Record<string, unknown>;
  status: QueueItemStatus;
  createdAtIso: string;
  attempts: number;
  error?: string;
}

const QUEUE_STORAGE_KEY = "fleetx-driver-offline-queue-v1";

interface DriverPwaStore {
  activeDriverId: string;
  currentStep: DriverTripStep;
  simulatedOffline: boolean;
  browserOnline: boolean;
  queue: OfflineMutation[];
  hydrated: boolean;

  hydrate: () => void;
  setActiveDriverId: (id: string) => void;
  setBrowserOnline: (online: boolean) => void;
  toggleSimulatedOffline: () => void;
  advanceTripStep: (shipmentId?: string) => { ok: boolean; step: DriverTripStep; queued: boolean };
  enqueueMutation: (
    actionType: OfflineMutation["actionType"],
    summary: string,
    payload: Record<string, unknown>,
    idempotencyKey: string
  ) => OfflineMutation;
  syncQueue: () => Promise<{ synced: number; failed: number }>;
  retryFailed: (id: string) => void;
  clearSynced: () => void;
}

function saveQueue(queue: OfflineMutation[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue.slice(0, 40)));
  } catch {
    // Ignore storage limits
  }
}

export const useDriverPwaStore = create<DriverPwaStore>((set, get) => ({
  activeDriverId: "DRV-001",
  currentStep: "In Transit",
  simulatedOffline: false,
  browserOnline: true,
  queue: [],
  hydrated: false,

  hydrate: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    let saved: OfflineMutation[] = [];
    try {
      const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw) as OfflineMutation[];
    } catch {
      saved = [];
    }
    set({
      queue: saved,
      browserOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      hydrated: true,
    });
  },

  setActiveDriverId: (id) => set({ activeDriverId: id }),

  setBrowserOnline: (online) => {
    set({ browserOnline: online });
    if (online && !get().simulatedOffline) {
      void get().syncQueue();
    }
  },

  toggleSimulatedOffline: () => {
    const nextOffline = !get().simulatedOffline;
    set({ simulatedOffline: nextOffline });
    if (!nextOffline && get().browserOnline) {
      void get().syncQueue();
    }
  },

  enqueueMutation: (actionType, summary, payload, idempotencyKey) => {
    // Prevent duplicate mutations with same idempotency key
    const existing = get().queue.find(
      (q) => q.idempotencyKey === idempotencyKey && q.status !== "failed"
    );
    if (existing) return existing;

    const online = get().browserOnline && !get().simulatedOffline;
    const item: OfflineMutation = {
      id: `MUT-${Date.now().toString().slice(-6)}`,
      idempotencyKey,
      actionType,
      summary,
      payload,
      status: online ? "synced" : "queued",
      createdAtIso: new Date().toISOString(),
      attempts: online ? 1 : 0,
    };
    const next = [item, ...get().queue];
    saveQueue(next);
    set({ queue: next });
    return item;
  },

  advanceTripStep: (shipmentId) => {
    const cur = get().currentStep;
    const idx = DRIVER_TRIP_SEQUENCE.indexOf(cur);
    if (idx === -1 || idx >= DRIVER_TRIP_SEQUENCE.length - 1) {
      return { ok: false, step: cur, queued: false };
    }
    const nextStep = DRIVER_TRIP_SEQUENCE[idx + 1];
    const online = get().browserOnline && !get().simulatedOffline;
    set({ currentStep: nextStep });

    get().enqueueMutation(
      "trip_status",
      `Trip step -> ${nextStep}${shipmentId ? ` (${shipmentId})` : ""}`,
      { shipmentId, step: nextStep },
      `trip_${shipmentId ?? "active"}_${nextStep}`
    );

    if (online && shipmentId) {
      const store = useFleetStore.getState();
      if (nextStep === "Shipment Picked Up") store.advanceShipmentStatus(shipmentId, "Picked Up");
      else if (nextStep === "In Transit") store.advanceShipmentStatus(shipmentId, "In Transit");
      else if (nextStep === "Arrived at Destination")
        store.advanceShipmentStatus(shipmentId, "Out for Delivery");
      else if (nextStep === "Completed") store.advanceShipmentStatus(shipmentId, "Delivered");
    }

    return { ok: true, step: nextStep, queued: !online };
  },

  syncQueue: async () => {
    const online = get().browserOnline && !get().simulatedOffline;
    if (!online) return { synced: 0, failed: 0 };

    const pending = get().queue.filter((q) => q.status === "queued" || q.status === "failed");
    if (pending.length === 0) return { synced: 0, failed: 0 };

    set((s) => ({
      queue: s.queue.map((q) =>
        q.status === "queued" ? { ...q, status: "syncing" } : q
      ),
    }));

    await new Promise((r) => setTimeout(r, 250));

    let synced = 0;
    const next = get().queue.map((q) => {
      if (q.status === "syncing" || q.status === "queued") {
        synced++;
        return { ...q, status: "synced" as const, attempts: q.attempts + 1, error: undefined };
      }
      return q;
    });
    saveQueue(next);
    set({ queue: next });
    return { synced, failed: 0 };
  },

  retryFailed: (id) => {
    set((s) => ({
      queue: s.queue.map((q) => (q.id === id ? { ...q, status: "queued" } : q)),
    }));
    void get().syncQueue();
  },

  clearSynced: () => {
    const next = get().queue.filter((q) => q.status !== "synced");
    saveQueue(next);
    set({ queue: next });
  },
}));
