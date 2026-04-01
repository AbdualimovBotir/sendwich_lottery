# 🥪 Sandwich Lottery — Tekin Hosting

## Arxitektura (100% tekin)

| Xizmat | Platforma | Limit |
|--------|-----------|-------|
| Frontend + Backend + Bot | **Vercel** | Cheksiz |
| PostgreSQL | **Supabase** | 500MB |
| Rate Limiting | **Upstash Redis** | 10k req/kun |

---

## 1-qadam: Supabase sozlash

1. https://supabase.com → yangi loyiha yarating
2. SQL Editor → `supabase/schema.sql` ni to'liq nusxalab ishlaing
3. SQL Editor → `supabase/seed.sql` ni ishlaing (default sovgalar)
4. Settings → API → URL va keys'larni nusxalab oling

---

## 2-qadam: Upstash Redis

1. https://upstash.com → tekin akkaunt → yangi Redis database
2. REST API → URL va Token'ni nusxalab oling

---

## 3-qadam: Telegram Bot

1. @BotFather → /newbot → token oling
2. Bot username'ni eslang (masalan: sandwich_lottery_bot)

---

## 4-qadam: Vercel deploy

```bash
# 1. GitHub ga yuklash
git init && git add . && git commit -m "init"
git remote add origin https://github.com/username/sandwich-lottery.git
git push -u origin main

# 2. vercel.com → "New Project" → GitHub repo'ni tanlang
# 3. Environment Variables bo'limida .env.local.example dagi
#    barcha o'zgaruvchilarni to'ldiring
# 4. Deploy bosingiz!
```

---

## 5-qadam: Webhook sozlash

Deploy bo'lgandan so'ng Admin panel → Webhook tugmasi

---

## 6-qadam: QR kodlar yaratish

Admin panel → Partiyalar → Yangi partiya → Yaratish → PDF eksport

---

## API endpointlar

| URL | Metod | Tavsif |
|-----|-------|--------|
| `/qr/[CODE]` | GET | Landing page |
| `/api/bot` | POST | Telegram webhook |
| `/api/generate` | POST | QR batch yaratish |
| `/api/export-pdf` | GET | PDF eksport |
| `/api/stats` | GET | Statistika |
| `/api/setup-webhook` | POST | Webhook sozlash |
| `/admin` | GET | Admin panel |

---

## Xususiyatlar

- ✅ Race condition himoya (PostgreSQL FOR UPDATE NOWAIT)
- ✅ Rate limiting per user (Upstash Redis, 8 soniya)
- ✅ Kunlik limit (20 ta urinish/kun)
- ✅ Og'irlikka asosli sovga tanlash
- ✅ Audit log
- ✅ Uzbek/Rus til qo'llab-quvvatlash
- ✅ PDF chipta eksport (3.5x2.5cm)
- ✅ Admin panel (login, statistika, batch, logs)
