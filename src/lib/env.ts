import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  NEXT_PUBLIC_DATA_MODE: z.enum(["demo", "api"]).default("demo"),
  NEXT_PUBLIC_API_BASE_URL: z
    .string()
    .url()
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_REALTIME_PROVIDER: z
    .enum(["mock", "websocket", "sse"])
    .default("mock"),
  NEXT_PUBLIC_REALTIME_WS_URL: z
    .string()
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_REALTIME_SSE_URL: z
    .string()
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_ENABLE_PWA: z.enum(["true", "false"]).default("true"),
});

export type ClientEnv = z.infer<typeof envSchema>;

let cachedEnv: ClientEnv | null = null;

export function getClientEnv(): ClientEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_DATA_MODE: process.env.NEXT_PUBLIC_DATA_MODE,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_REALTIME_PROVIDER: process.env.NEXT_PUBLIC_REALTIME_PROVIDER,
    NEXT_PUBLIC_REALTIME_WS_URL: process.env.NEXT_PUBLIC_REALTIME_WS_URL,
    NEXT_PUBLIC_REALTIME_SSE_URL: process.env.NEXT_PUBLIC_REALTIME_SSE_URL,
    NEXT_PUBLIC_ENABLE_PWA: process.env.NEXT_PUBLIC_ENABLE_PWA,
  });

  if (!parsed.success) {
    cachedEnv = envSchema.parse({});
    return cachedEnv;
  }

  // Enforce safe fallback: never switch to live API mode without a base URL
  if (parsed.data.NEXT_PUBLIC_DATA_MODE === "api" && !parsed.data.NEXT_PUBLIC_API_BASE_URL) {
    cachedEnv = { ...parsed.data, NEXT_PUBLIC_DATA_MODE: "demo" };
    return cachedEnv;
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isDemoMode(): boolean {
  return getClientEnv().NEXT_PUBLIC_DATA_MODE === "demo";
}
