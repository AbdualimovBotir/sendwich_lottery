
import Head   from 'next/head';
import { useRouter } from 'next/router';

const BG   = '#0F0F23';
const C1   = '#FF6B35';
const C2   = '#F7C948';

export default function Landing() {
  const { query }    = useRouter();
  const code         = query.code || '';
  const botUser      = process.env.NEXT_PUBLIC_BOT_USERNAME  || 'your_bot';
  const biz          = process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Sandwich Shop';
  const slogan       = process.env.NEXT_PUBLIC_SLOGAN        || 'Har bir sandvichda sovga!';
  const channelUrl   = process.env.NEXT_PUBLIC_CHANNEL_URL   || '';
  const instUrl      = process.env.NEXT_PUBLIC_INSTAGRAM_URL || '';
  const tgUrl        = `https://t.me/${botUser}?start=${code}`;

  const track = (btn) => {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ button: btn, code }),
    }).catch(() => {});
  };

  return (
    <>
      <Head>
        <title>{biz} — Yutib oling!</title>
        <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
        <meta name="theme-color" content={BG}/>
      </Head>
      <main style={{ background:BG, minHeight:'100vh', display:'flex',
        alignItems:'center', justifyContent:'center', padding:20 }}>
        <div style={{ width:'100%', maxWidth:400, textAlign:'center' }}>

          <div style={{ width:90, height:90, borderRadius:'50%',
            background:`linear-gradient(135deg,${C1},${C2})`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:42, margin:'0 auto 20px', border:`3px solid ${C1}` }}>
            🥪
          </div>

          <h1 style={{ color:'#fff', fontSize:'1.7rem', fontWeight:800, marginBottom:8 }}>
            {biz}
          </h1>
          <p style={{ color:'#999', fontSize:'1rem', marginBottom:36 }}>{slogan}</p>

          <a href={tgUrl} onClick={() => track('telegram')}
            style={{ display:'flex', alignItems:'center', justifyContent:'center',
              gap:10, width:'100%', padding:'16px 20px', borderRadius:14,
              background:`linear-gradient(135deg,${C1},${C2})`,
              color:'#fff', fontWeight:700, fontSize:'1rem', marginBottom:12 }}>
            <svg width={22} viewBox="0 0 24 24" fill="white">
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12
                12-5.373 12-12S18.627 0 12 0zm5.562 8.248-2.013
                9.484c-.148.658-.537.818-1.084.508l-3-2.21-1.448
                1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023
                c.242-.213-.054-.332-.373-.12L7.24 14.748l-2.95-.924
                c-.641-.2-.654-.641.136-.953l11.52-4.44
                c.535-.194 1.004.13.616.817z"/>
            </svg>
            Telegram Botni ochish
          </a>

          {channelUrl &&
            <a href={channelUrl} onClick={() => track('channel')}
              style={{ display:'flex', alignItems:'center', justifyContent:'center',
                gap:8, width:'100%', padding:'14px 20px', borderRadius:14,
                background:'#229ED9', color:'#fff', fontWeight:700, marginBottom:12 }}>
              📢 Telegram Kanal
            </a>}

          {instUrl &&
            <a href={instUrl} onClick={() => track('instagram')}
              style={{ display:'flex', alignItems:'center', justifyContent:'center',
                gap:8, width:'100%', padding:'14px 20px', borderRadius:14,
                background:'#E1306C', color:'#fff', fontWeight:700, marginBottom:12 }}>
              📸 Instagram
            </a>}

          <p style={{ color:'#333', fontSize:'0.75rem', marginTop:28 }}>
            © {new Date().getFullYear()} {biz}
          </p>
        </div>
        <style>{`
          @keyframes pulse {
            0%,100%{box-shadow:0 0 0 0 rgba(255,107,53,.4)}
            50%    {box-shadow:0 0 0 14px rgba(255,107,53,0)}
          }
          a:first-of-type { animation: pulse 2s infinite; }
        `}</style>
      </main>
    </>
  );
}
