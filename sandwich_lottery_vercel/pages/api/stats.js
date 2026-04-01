import { getSupabase }   from '../../lib/supabase.js';
import { checkAdminAuth } from '../../lib/auth.js';

export default async function handler(req, res) {
  if (!checkAdminAuth(req)) return res.status(401).json({ error: 'Unauthorized' });
  const sb   = getSupabase();
  const ago  = new Date(Date.now() - 30*24*60*60*1000).toISOString();

  const [playsRes, usersRes, qrRes, usedRes, distRes] = await Promise.all([
    sb.from('plays').select('id', { count:'exact', head:true }).gte('created_at', ago),
    sb.from('plays').select('user_id').gte('created_at', ago),
    sb.from('qr_tokens').select('id', { count:'exact', head:true }),
    sb.from('qr_tokens').select('id', { count:'exact', head:true }).eq('is_used', true),
    sb.from('plays').select('prize:prizes(prize_type)').gte('created_at', ago),
  ]);

  const distMap = {};
  for (const p of distRes.data || []) {
    const t = p.prize?.prize_type || 'unknown';
    distMap[t] = (distMap[t]||0) + 1;
  }
  const dist = Object.entries(distMap).map(([k,v]) => ({
    prize__prize_type: k, count: v
  }));

  const uniqueUsers = new Set((usersRes.data||[]).map(p=>p.user_id)).size;

  res.json({
    total_plays:        playsRes.count  || 0,
    unique_users:       uniqueUsers,
    total_qr:           qrRes.count     || 0,
    used_qr:            usedRes.count   || 0,
    prize_distribution: dist,
  });
}
