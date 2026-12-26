export type LogLevel = "info" | "warn" | "error";

export interface StructuredLogEntry {
  id: string;
  timestampIso: string;
  level: LogLevel;
  module: string;
  message: string;
  correlationId?: string;
  errorCode?: string;
}

class ObservabilityLogger {
  private entries: StructuredLogEntry[] = [];
  private readonly maxEntries = 100;

  log(
    level: LogLevel,
    module: string,
    message: string,
    meta?: { correlationId?: string; errorCode?: string }
  ) {
    const entry: StructuredLogEntry = {
      id: `OBS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      level,
      module,
      message,
      correlationId: meta?.correlationId,
      errorCode: meta?.errorCode,
    };
    this.entries.unshift(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.length = this.maxEntries;
    }
  }

  getEntries(): StructuredLogEntry[] {
    return [...this.entries];
  }

  clear() {
    this.entries = [];
  }
}

export const fleetLogger = new ObservabilityLogger();
