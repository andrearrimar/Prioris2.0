interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const analysisLimits = new Map<string, RateLimitEntry>();
const authLimits = new Map<string, RateLimitEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of analysisLimits.entries()) {
    if (now > entry.resetAt) analysisLimits.delete(key);
  }
  for (const [key, entry] of authLimits.entries()) {
    if (now > entry.resetAt) authLimits.delete(key);
  }
}, 10 * 60 * 1000);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

function checkLimit(
  map: Map<string, RateLimitEntry>,
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  let entry = map.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs };
    map.set(key, entry);
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  map.set(key, entry);
  return { allowed: true, remaining: limit - entry.count, resetAt: entry.resetAt };
}

export function checkAnalysisRateLimit(journeyId: string): RateLimitResult {
  return checkLimit(analysisLimits, `analysis:${journeyId}`, 5, 60 * 60 * 1000);
}

export function checkSignupRateLimit(ipAddress: string): RateLimitResult {
  return checkLimit(authLimits, `signup:${ipAddress}`, 5, 60 * 60 * 1000);
}

export function checkLoginRateLimit(email: string): RateLimitResult {
  return checkLimit(authLimits, `login:${email.toLowerCase()}`, 10, 15 * 60 * 1000);
}

export function getClientIP(request: Request): string {
  const headers = request.headers;
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return headers.get('cf-connecting-ip') || headers.get('x-real-ip') || '127.0.0.1';
}
