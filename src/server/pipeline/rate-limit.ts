export const MAX_BODY_BYTES = 32_768;

export type RateLimitOptions = {
  limit?: number;
  windowMs?: number;
  now?: number;
  namespace?: string;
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

function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, "").toLowerCase();
  if (clean === "::1" || clean === "::" || clean.startsWith("127.")) return true;
  if (clean.startsWith("10.") || clean.startsWith("192.168.") || clean.startsWith("169.254.")) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(clean)) return true;
  return clean.startsWith("fc") || clean.startsWith("fd") || clean.startsWith("fe80:");
}

/**
 * Extracts client IP preferring proxy-set `x-real-ip`, then the rightmost
 * non-private entry in `x-forwarded-for` to resist client-spoofed leading values.
 */
export function getClientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const ips = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    for (let i = ips.length - 1; i >= 0; i--) {
      if (!isPrivateOrLoopbackIp(ips[i])) return ips[i];
    }
    if (ips.length > 0) return ips[ips.length - 1];
  }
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

/**
 * Sliding-window in-memory per-IP rate limiter (namespaced by route; best-effort per
 * serverless instance without an external store, never logs IPs).
 */
export function checkRateLimit(ip: string, options: RateLimitOptions = {}): RateLimitResult {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = options.now ?? Date.now();
  const cutoff = now - windowMs;
  const key = `${options.namespace ?? "default"}:${ip}`;

  pruneMap(cutoff);

  const existing = (hitsByIp.get(key) ?? []).filter((t) => t > cutoff);
  if (existing.length >= limit) {
    hitsByIp.set(key, existing);
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.push(now);
  hitsByIp.set(key, existing);
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(): void {
  hitsByIp.clear();
}
