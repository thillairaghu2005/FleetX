export interface ReconnectPolicyOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  maxAttempts?: number;
}

export class ReconnectPolicy {
  private attempt = 0;
  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly maxAttempts: number;

  constructor(opts: ReconnectPolicyOptions = {}) {
    this.baseDelayMs = opts.baseDelayMs ?? 1000;
    this.maxDelayMs = opts.maxDelayMs ?? 30000;
    this.maxAttempts = opts.maxAttempts ?? 6;
  }

  canRetry(): boolean {
    return this.attempt < this.maxAttempts;
  }

  nextDelayMs(): number {
    const exp = Math.min(this.maxDelayMs, this.baseDelayMs * 2 ** this.attempt);
    this.attempt += 1;
    const jitter = Math.round(exp * 0.15 * Math.random());
    return exp + jitter;
  }

  reset(): void {
    this.attempt = 0;
  }

  getAttempts(): number {
    return this.attempt;
  }
}
