
import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';

const S = {
  page:    { fontFamily:'system-ui,sans-serif', background:'#f8f8f6',
             minHeight:'100vh', padding:'0 0 60px' },
  nav:     { background:'#fff', borderBottom:'1px solid #eee', padding:'14px 24px',
             display:'flex', alignItems:'center', justifyContent:'space-between' },
  navTitle:{ fontWeight:700, fontSize:'1.1rem' },
  main:    { maxWidth:960, margin:'0 auto', padding:'24px 16px' },
  card:    { background:'#fff', border:'1px solid #eee', borderRadius:12,
             padding:'20px 24px', marginBottom:16 },
  h2:      { fontSize:'1rem', fontWeight:600, marginBottom:16 },
  row:     { display:'flex', gap:12, flexWrap:'wrap' },
  stat:    { flex:'1 1 140px', background:'#f5f5f3', borderRadius:8,
             padding:'14px 16px', textAlign:'center' },
  statVal: { fontSize:'1.8rem', fontWeight:700, color:'#1a1a1a' },
  statLbl: { fontSize:'12px', color:'#888', marginTop:4 },
  input:   { border:'1px solid #ddd', borderRadius:8, padding:'9px 12px',
             fontSize:'14px', outline:'none', width:'100%' },
  btn:     { border:'1px solid #ccc', borderRadius:8, padding:'9px 18px',
             fontSize:'14px', cursor:'pointer', background:'#fff' },
  btnPrimary:{ border:'none', borderRadius:8, padding:'10px 20px',
               fontSize:'14px', cursor:'pointer',
               background:'linear-gradient(135deg,#FF6B35,#F7C948)',
               color:'#fff', fontWeight:600 },
  tag:     { display:'inline-block', padding:'2px 8px', borderRadius:99,
             fontSize:'11px', fontWeight:500 },
  table:   { width:'100%', borderCollapse:'collapse', fontSize:'13px' },
  th:      { textAlign:'left', padding:'8px 10px', borderBottom:'1px solid #eee',
             color:'#888', fontWeight:500 },
  td:      { padding:'9px 10px', borderBottom:'1px solid #f5f5f3' },
};

const PRIZE_COLORS = {
  lose:'#6b7280', small:'#2563eb', medium:'#7c3aed', big:'#d97706', jackpot:'#dc2626'
};

export default function Admin() {
  const [authed,  setAuthed]  = useState(false);
  const [pass,    setPass]    = useState('');
  const [view,    setView]    = useState('dashboard');
  const [stats,   setStats]   = useState(null);
  const [batches, setBatches] = useState([]);
  const [prizes,  setPrizes]  = useState([]);
  const [logs,    setLogs]    = useState([]);
  const [bName,   setBName]   = useState('Yangi Partiya');
  const [bCount,  setBCount]  = useState(100);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const api = useCallback(async (path, method = 'GET', body = null) => {
    const t = sessionStorage.getItem('admin_token') || '';
    const r = await fetch(path, {
      method,
      headers: { 'Content-Type':'application/json', 'Authorization':`Bearer ${t}` },
      body: body ? JSON.stringify(body) : null,
    });
    return r.json();
  }, []);

  const login = async () => {
    const d = await api('/api/admin/login', 'POST', { password: pass });
    if (d.ok) { sessionStorage.setItem('admin_token', pass); setAuthed(true); }
    else       setMessage("Parol noto'g'ri!");
  };

  useEffect(() => {
    const t = typeof window !== 'undefined' && sessionStorage.getItem('admin_token');
    if (t) setAuthed(true);
  }, []);

  useEffect(() => {
    if (!authed) return;
    if (view === 'dashboard') api('/api/stats').then(setStats);
    if (view === 'batches')   api('/api/admin/batches').then(d => setBatches(d.data||[]));
    if (view === 'prizes')    api('/api/admin/prizes').then(d => setPrizes(d.data||[]));
    if (view === 'logs')      api('/api/admin/logs').then(d => setLogs(d.data||[]));
  }, [authed, view, api]);

  const generateBatch = async () => {
    setLoading(true); setMessage('');
    const d = await api('/api/generate', 'POST', { name: bName, count: bCount });
    setMessage(d.success ? `✅ ${d.count} ta QR kod yaratildi (Batch ID: ${d.batch_id})` : d.error);
    setLoading(false);
    api('/api/admin/batches').then(d => setBatches(d.data||[]));
  };

  const setupWebhook = async () => {
    setLoading(true);
    const d = await api('/api/setup-webhook', 'POST');
    setMessage(d.ok ? '✅ Webhook muvaffaqiyatli sozlandi!' : JSON.stringify(d));
    setLoading(false);
  };

  const exportPdf = (batchId) => {
    const t = sessionStorage.getItem('admin_token') || '';
    window.open(`/api/export-pdf?batch_id=${batchId}&limit=100&token=${t}`);
  };

  if (!authed) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
      minHeight:'100vh', background:'#f8f8f6', fontFamily:'system-ui,sans-serif' }}>
      <div style={{ ...S.card, width:'100%', maxWidth:360, textAlign:'center' }}>
        <div style={{ fontSize:36, marginBottom:12 }}>🔐</div>
        <h1 style={{ fontSize:'1.3rem', fontWeight:700, marginBottom:20 }}>Admin Panel</h1>
        <input type="password" placeholder="Parol" value={pass}
          onChange={e=>setPass(e.target.value)}
          onKeyDown={e=>e.key==='Enter'&&login()}
          style={{ ...S.input, marginBottom:12 }}/>
        <button onClick={login} style={{ ...S.btnPrimary, width:'100%', padding:'12px' }}>
          Kirish
        </button>
        {message && <p style={{ color:'red', marginTop:10, fontSize:13 }}>{message}</p>}
      </div>
    </div>
  );

  return (
    <>
      <Head><title>Admin Panel</title></Head>
      <div style={S.page}>
        <nav style={S.nav}>
          <span style={S.navTitle}>🥪 Sandwich Lottery Admin</span>
          <div style={{ display:'flex', gap:8 }}>
            {['dashboard','batches','prizes','logs'].map(v => (
              <button key={v} onClick={() => setView(v)}
                style={{ ...S.btn,
                  background: view===v ? '#1a1a1a' : '#fff',
                  color:      view===v ? '#fff'    : '#333',
                  border:     view===v ? 'none'    : '1px solid #ccc',
                  fontWeight: view===v ? 600       : 400,
                }}>
                {{ dashboard:'📊 Statistika', batches:'📦 Partiyalar',
                   prizes:'🎁 Sovgalar', logs:'🔍 Loglar' }[v]}
              </button>
            ))}
            <button onClick={setupWebhook} style={{ ...S.btn, color:'#2563eb' }}>
              🔗 Webhook
            </button>
          </div>
        </nav>

        <main style={S.main}>
          {message &&
            <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0',
              borderRadius:8, padding:'10px 14px', marginBottom:16, fontSize:13 }}>
              {message}
            </div>}

          {view === 'dashboard' && stats && (
            <>
              <div style={S.row}>
                {[
                  ['total_plays',   "🎮 Jami o'yinlar"],
                  ['unique_users',  '👤 Foydalanuvchilar'],
                  ['total_qr',      '🔲 QR kodlar'],
                  ['used_qr',       '✅ Ishlatilgan'],
                ].map(([k, lbl]) => (
                  <div key={k} style={S.stat}>
                    <div style={S.statVal}>{stats[k] ?? 0}</div>
                    <div style={S.statLbl}>{lbl}</div>
                  </div>
                ))}
              </div>
              <div style={{ ...S.card, marginTop:16 }}>
                <div style={S.h2}>Sovgalar bo'yicha taqsimot (30 kun)</div>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Tur</th>
                      <th style={S.th}>Soni</th>
                      <th style={S.th}>Foiz</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats.prize_distribution || []).map(r => (
                      <tr key={r.prize__prize_type}>
                        <td style={S.td}>
                          <span style={{ ...S.tag,
                            background: PRIZE_COLORS[r.prize__prize_type]+'22',
                            color:      PRIZE_COLORS[r.prize__prize_type] }}>
                            {r.prize__prize_type}
                          </span>
                        </td>
                        <td style={S.td}>{r.count}</td>
                        <td style={S.td}>
                          {stats.total_plays
                            ? ((r.count/stats.total_plays)*100).toFixed(1)+'%'
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'batches' && (
            <>
              <div style={S.card}>
                <div style={S.h2}>Yangi QR partiya yaratish</div>
                <div style={{ ...S.row, alignItems:'flex-end' }}>
                  <div style={{ flex:2 }}>
                    <label style={{ fontSize:12, color:'#888', display:'block', marginBottom:4 }}>
                      Partiya nomi
                    </label>
                    <input value={bName} onChange={e=>setBName(e.target.value)} style={S.input}/>
                  </div>
                  <div style={{ flex:1 }}>
                    <label style={{ fontSize:12, color:'#888', display:'block', marginBottom:4 }}>
                      Soni (max 1000)
                    </label>
                    <input type="number" min={1} max={1000} value={bCount}
                      onChange={e=>setBCount(parseInt(e.target.value))} style={S.input}/>
                  </div>
                  <button onClick={generateBatch} disabled={loading}
                    style={{ ...S.btnPrimary, opacity: loading ? .6 : 1 }}>
                    {loading ? 'Yaratilmoqda...' : '➕ Yaratish'}
                  </button>
                </div>
              </div>
              <div style={S.card}>
                <div style={S.h2}>Barcha partiyalar</div>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>ID</th>
                      <th style={S.th}>Nomi</th>
                      <th style={S.th}>Kodlar</th>
                      <th style={S.th}>Sana</th>
                      <th style={S.th}>Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map(b => (
                      <tr key={b.id}>
                        <td style={S.td}>{b.id}</td>
                        <td style={S.td}>{b.name}</td>
                        <td style={S.td}>{b.total_codes}</td>
                        <td style={S.td}>{new Date(b.created_at).toLocaleDateString()}</td>
                        <td style={S.td}>
                          <button onClick={()=>exportPdf(b.id)}
                            style={{ ...S.btn, fontSize:12, padding:'4px 10px' }}>
                            📄 PDF (100)
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!batches.length &&
                      <tr><td colSpan={5} style={{ ...S.td, color:'#aaa', textAlign:'center' }}>
                        Hali partiya yo'q
                      </td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'prizes' && (
            <div style={S.card}>
              <div style={S.h2}>Sovgalar ro'yxati</div>
              <table style={S.table}>
                <thead>
                  <tr>
                    <th style={S.th}>Tur</th>
                    <th style={S.th}>Nomi</th>
                    <th style={S.th}>Og'irlik</th>
                    <th style={S.th}>Zaxira</th>
                    <th style={S.th}>Berilgan</th>
                    <th style={S.th}>Holat</th>
                  </tr>
                </thead>
                <tbody>
                  {prizes.map(p => (
                    <tr key={p.id}>
                      <td style={S.td}>
                        <span style={{ ...S.tag,
                          background: PRIZE_COLORS[p.prize_type]+'22',
                          color:      PRIZE_COLORS[p.prize_type] }}>
                          {p.prize_type}
                        </span>
                      </td>
                      <td style={S.td}>{p.name}</td>
                      <td style={S.td}>{p.probability_weight}</td>
                      <td style={S.td}>{p.stock_limit ?? '∞'}</td>
                      <td style={S.td}>{p.redeemed_count}</td>
                      <td style={S.td}>
                        <span style={{ ...S.tag,
                          background: p.is_active ? '#dcfce7' : '#fee2e2',
                          color:      p.is_active ? '#166534' : '#991b1b' }}>
                          {p.is_active ? '✅ Faol' : "❌ O'chiq"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ fontSize:12, color:'#aaa', marginTop:12 }}>
                Sovgalarni o'zgartirish uchun Supabase Dashboard → prizes jadvaliga kiring.
              </p>
            </div>
          )}

          {view === 'logs' && (
            <div style={S.card}>
              <div style={S.h2}>So'nggi 50 ta log yozuvi</div>
              <table style={S.table}>
                <thead>
                  <tr>
                    <th style={S.th}>Harakat</th>
                    <th style={S.th}>Telegram ID</th>
                    <th style={S.th}>QR Kod</th>
                    <th style={S.th}>IP</th>
                    <th style={S.th}>Vaqt</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(l => (
                    <tr key={l.id}>
                      <td style={S.td}>
                        <span style={{ ...S.tag,
                          background: l.action_type.includes('WIN') ? '#dcfce7' :
                                      l.action_type.includes('FRAUD')||l.action_type.includes('BANNED') ? '#fee2e2' : '#f5f5f3',
                          color:      l.action_type.includes('WIN') ? '#166534' :
                                      l.action_type.includes('FRAUD')||l.action_type.includes('BANNED') ? '#991b1b' : '#333' }}>
                          {l.action_type}
                        </span>
                      </td>
                      <td style={S.td}>{l.telegram_id || '—'}</td>
                      <td style={{ ...S.td, fontFamily:'monospace', fontSize:12 }}>{l.qr_code || '—'}</td>
                      <td style={S.td}>{l.ip_address || '—'}</td>
                      <td style={S.td}>{new Date(l.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                  {!logs.length &&
                    <tr><td colSpan={5} style={{ ...S.td, color:'#aaa', textAlign:'center' }}>
                      Log yo'q
                    </td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
