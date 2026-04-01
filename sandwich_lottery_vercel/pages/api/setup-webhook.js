import { checkAdminAuth } from '../../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!checkAdminAuth(req))   return res.status(401).json({ error: 'Unauthorized' });

  const siteUrl    = process.env.NEXT_PUBLIC_SITE_URL;
  const botToken   = process.env.TELEGRAM_BOT_TOKEN;
  const secret     = process.env.TELEGRAM_WEBHOOK_SECRET;
  const webhookUrl = `${siteUrl}/api/bot`;

  const r = await fetch(
    `https://api.telegram.org/bot${botToken}/setWebhook`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url:             webhookUrl,
        secret_token:    secret,
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: true,
      }),
    }
  );
  const data = await r.json();
  return res.json({ ...data, webhook_url: webhookUrl });
}
