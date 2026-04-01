import { getSupabase }   from '../../lib/supabase.js';
import { checkAdminAuth } from '../../lib/auth.js';
import crypto             from 'crypto';

function genCode() {
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf   = crypto.randomBytes(12);
  let   out   = '';
  for (let i = 0; i < 12; i++) out += alpha[buf[i] % alpha.length];
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!checkAdminAuth(req))   return res.status(401).json({ error: 'Unauthorized' });

  const { name = 'Yangi Partiya', count = 100 } = req.body;
  const n  = Math.min(Math.max(1, parseInt(count) || 100), 1000);
  const sb = getSupabase();

  const { data: batch, error: be } = await sb
    .from('ticket_batches')
    .insert({ name, total_codes: n })
    .select().single();

  if (be) return res.status(500).json({ error: be.message });

  const codes = new Set();
  while (codes.size < n) codes.add(genCode());
  const rows = [...codes].map(code => ({ code, batch_id: batch.id }));

  const CHUNK = 100;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await sb.from('qr_tokens').insert(rows.slice(i, i + CHUNK));
    if (error) return res.status(500).json({ error: error.message });
  }

  return res.json({ success: true, batch_id: batch.id, count: n, name: batch.name });
}
