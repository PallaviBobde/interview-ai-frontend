const buckets = new Map();

export function rateLimit({ key, limit, windowMs }) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.start >= windowMs) {
    buckets.set(key, { start: now, count: 1 });
    return { ok: true, remaining: limit - 1, reset: now + windowMs };
  }

  if (bucket.count >= limit) {
    return { ok: false, remaining: 0, reset: bucket.start + windowMs };
  }

  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, reset: bucket.start + windowMs };
}
