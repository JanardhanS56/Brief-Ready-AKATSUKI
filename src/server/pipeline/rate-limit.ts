export const MAX_BODY_BYTES = 32_768;

export type RateLimitOptions = {
  limit?: number;
  windowMs?: number;
  now?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

const DEFAULT_LIMIT = 20;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 5_000;

const hitsByIp = new Map<string, number[]>();

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function pruneMap(cutoff: number): void {
  if (hitsByIp.size <= MAX_TRACKED_IPS) return;
  for (const [ip, timestamps] of hitsByIp) {
    const recent = timestamps.filter((t) => t > cutoff);
    if (recent.length === 0) hitsByIp.delete(ip);
    else hitsByIp.set(ip, recent);
  }
}

/** Sliding-window in-memory per-IP rate limiter (stateless-friendly, never logs IPs). */
export function checkRateLimit(ip: string, options: RateLimitOptions = {}): RateLimitResult {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = options.now ?? Date.now();
  const cutoff = now - windowMs;

  pruneMap(cutoff);

  const existing = (hitsByIp.get(ip) ?? []).filter((t) => t > cutoff);
  if (existing.length >= limit) {
    hitsByIp.set(ip, existing);
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.push(now);
  hitsByIp.set(ip, existing);
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(): void {
  hitsByIp.clear();
}
