import { getSupabase }   from '../../lib/supabase.js';
import { checkAdminAuth } from '../../lib/auth.js';
import QRCode             from 'qrcode';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();

  const tokenFromQuery = req.query.token;
  if (tokenFromQuery) {
    req.headers['authorization'] = `Bearer ${tokenFromQuery}`;
  }
  if (!checkAdminAuth(req)) return res.status(401).json({ error: 'Unauthorized' });

  const { batch_id, limit = 100 } = req.query;
  const n  = Math.min(parseInt(limit) || 100, 100);
  const sb = getSupabase();

  const { data: tokens, error } = await sb
    .from('qr_tokens').select('code')
    .eq('batch_id', batch_id).limit(n);

  if (error) return res.status(500).json({ error: error.message });
  if (!tokens?.length) return res.status(404).json({ error: 'Token topilmadi' });

  const botUser = process.env.NEXT_PUBLIC_BOT_USERNAME;

  const A4W=595, A4H=842, M=28, TW=99, TH=70, GAP=8;
  const cols     = Math.floor((A4W - 2*M + GAP) / (TW + GAP));
  const rows     = Math.floor((A4H - 2*M + GAP) / (TH + GAP));
  const perPage  = cols * rows;

  const pdf  = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontR= await pdf.embedFont(StandardFonts.Helvetica);

  let page;

  for (let i = 0; i < tokens.length; i++) {
    const { code } = tokens[i];
    if (i % perPage === 0) page = pdf.addPage([A4W, A4H]);

    const pos = i % perPage;
    const col = pos % cols;
    const row = Math.floor(pos / cols);
    const x   = M + col * (TW + GAP);
    const y   = A4H - M - (row + 1) * (TH + GAP) + GAP;

    const url = `https://t.me/${botUser}?start=${code}`;
    const qrBuf = await QRCode.toBuffer(url, {
      width: 200, margin: 1, errorCorrectionLevel: 'H',
    });
    const qrImg = await pdf.embedPng(qrBuf);

    page.drawRectangle({ x, y, width:TW, height:TH,
      color: rgb(1,1,1), borderColor: rgb(.8,.8,.8), borderWidth: .5 });

    page.drawRectangle({ x, y:y+TH-18, width:TW, height:18,
      color: rgb(1,.42,.2) });
    page.drawText('SANDWICH LOTTERY', {
      x:x+4, y:y+TH-13, size:6, font, color:rgb(1,1,1) });

    const qrS = TH - 22;
    page.drawImage(qrImg, { x:x+TW-qrS-3, y:y+2, width:qrS, height:qrS });

    page.drawText('Scan & Win!', { x:x+4, y:y+22, size:5, font:fontR, color:rgb(.5,.5,.5) });
    page.drawText(code, { x:x+4, y:y+10, size:5, font:fontR, color:rgb(.6,.6,.6) });

    page.drawRectangle({ x, y, width:TW, height:TH,
      borderColor:rgb(.7,.7,.7), borderWidth:.3 });
  }

  const bytes = await pdf.save();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="batch_${batch_id}.pdf"`);
  res.send(Buffer.from(bytes));
}
