import type { z } from "zod";
import { getClientEnv } from "@/lib/env";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly correlationId?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RequestOptions<T> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
  schema?: z.ZodType<T>;
  headers?: Record<string, string>;
}

type TokenGetter = () => Promise<string | null> | string | null;

export class FleetApiClient {
  private getToken: TokenGetter | null = null;

  setTokenProvider(fn: TokenGetter) {
    this.getToken = fn;
  }

  async request<T>(path: string, opts: RequestOptions<T> = {}): Promise<T> {
    const env = getClientEnv();
    if (!env.NEXT_PUBLIC_API_BASE_URL) {
      throw new ApiError(
        "Backend API base URL is not configured; operating in Demo Mode.",
        503,
        "BACKEND_NOT_CONFIGURED"
      );
    }

    const method = opts.method ?? "GET";
    const timeoutMs = opts.timeoutMs ?? 10000;
    const maxRetries = method === "GET" ? (opts.retries ?? 2) : 0;
    const correlationId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `fx-${Date.now()}`;

    const baseUrl = env.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

    let lastErr: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      if (opts.signal) {
        opts.signal.addEventListener("abort", () => controller.abort(), { once: true });
      }

      try {
        const token = this.getToken ? await this.getToken() : null;
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "X-Correlation-ID": correlationId,
          ...opts.headers,
        };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(url, {
          method,
          headers,
          body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!res.ok) {
          throw new ApiError(
            `API request failed (${res.status})`,
            res.status,
            "HTTP_ERROR",
            correlationId
          );
        }

        const json: unknown = res.status === 204 ? undefined : await res.json();
        if (opts.schema) {
          const parsed = opts.schema.safeParse(json);
          if (!parsed.success) {
            throw new ApiError(
              "API response failed runtime schema validation",
              502,
              "SCHEMA_MISMATCH",
              correlationId
            );
          }
          return parsed.data;
        }
        return json as T;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        const isAbort = err instanceof Error && err.name === "AbortError";
        if (attempt >= maxRetries || isAbort) break;
        await new Promise((r) => setTimeout(r, 250 * 2 ** attempt));
      }
    }

    if (lastErr instanceof ApiError) throw lastErr;
    throw new ApiError(
      lastErr instanceof Error ? lastErr.message : "Network request error",
      0,
      "NETWORK_ERROR",
      correlationId
    );
  }
}

export const fleetApiClient = new FleetApiClient();
