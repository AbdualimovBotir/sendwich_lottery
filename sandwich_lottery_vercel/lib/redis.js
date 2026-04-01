import { Redis } from '@upstash/redis';

let _redis = null;

function getRedis() {
  if (_redis) return _redis;
  _redis = new Redis({
    url:   process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  return _redis;
}

/** true = rate limited (blokla) */
export async function checkRateLimit(telegramId) {
  try {
    const r   = getRedis();
    const key = `rl:${telegramId}`;
    const hit = await r.get(key);
    if (hit) return true;
    await r.set(key, 1, { ex: 8 });
    return false;
  } catch {
    return false;
  }
}

/** true = kunlik limit oshib ketdi */
export async function checkDailyLimit(telegramId) {
  try {
    const r    = getRedis();
    const date = new Date().toISOString().split('T')[0];
    const key  = `daily:${telegramId}:${date}`;
    const cnt  = await r.incr(key);
    if (cnt === 1) await r.expire(key, 86400);
    return cnt > 20;
  } catch {
    return false;
  }
}
