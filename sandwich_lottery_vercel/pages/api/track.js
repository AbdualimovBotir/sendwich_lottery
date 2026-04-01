import { getSupabase } from '../../lib/supabase.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { button, code } = req.body || {};
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  await getSupabase().from('audit_logs').insert({
    action_type: 'LANDING_CLICK',
    qr_code:     code || '',
    ip_address:  ip,
    metadata:    { button },
  });
  res.json({ ok: true });
}
