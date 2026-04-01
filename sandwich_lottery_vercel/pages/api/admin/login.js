export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { password } = req.body || {};
  const ok = password === process.env.ADMIN_PASSWORD && password?.length > 0;
  return res.json({ ok });
}
