import { getSupabase }   from '../../../lib/supabase.js';
import { checkAdminAuth } from '../../../lib/auth.js';

export default async function handler(req, res) {
  if (!checkAdminAuth(req)) return res.status(401).json({ error: 'Unauthorized' });
  const { data, error } = await getSupabase()
    .from('prizes')
    .select('*')
    .order('probability_weight', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ data });
}
