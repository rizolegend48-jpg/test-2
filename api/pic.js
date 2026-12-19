// Bot pic upload — Firebase Storage ke bina (Storage ke liye billing chahiye hoti hai).
// Image Firestore mein save hoti hai (collection bot_pic_files, sirf server se), public link: /api/pic?id=<id>
//   POST /api/pic   Authorization: Bearer <Firebase ID token>, body = JPEG bytes (max 700 KB)  -> { id }
//   GET  /api/pic?id=<id>                                                                       -> image
// Vercel env: FIREBASE_SERVICE_ACCOUNT (accounts tab wala hi, poora service account JSON)
const crypto = require('crypto');

let admin = null;
function fb() {
  if (admin) return admin;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('Server par FIREBASE_SERVICE_ACCOUNT set nahi hai. Abhi "link se badlo" use karo.');
  let cred;
  try { cred = JSON.parse(raw); } catch (_) { throw new Error('FIREBASE_SERVICE_ACCOUNT sahi JSON nahi hai'); }
  if (cred.private_key) cred.private_key = String(cred.private_key).replace(/\\n/g, '\n');
  const a = require('firebase-admin');
  if (!a.apps.length) a.initializeApp({ credential: a.credential.cert(cred) });
  admin = a;
  return admin;
}

const COL = 'bot_pic_files';
const MAX = 700 * 1024;      // Firestore doc 1 MB se kam rehna chahiye (base64 mein ~33% badhta hai)
const KEEP = 5;              // har user ki sirf akhri 5 pics rakhte hain

const readBody = (req) => new Promise((resolve, reject) => {
  if (Buffer.isBuffer(req.body)) return resolve(req.body);
  if (typeof req.body === 'string') return resolve(Buffer.from(req.body, 'binary'));
  const chunks = []; let n = 0;
  req.on('data', c => { n += c.length; if (n > MAX + 1024) { reject(new Error('big')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks)));
  req.on('error', reject);
});

module.exports = async (req, res) => {
  // Jaanch: browser mein /api/pic?ping=1 kholo -> {"ok":true,"configured":true} aana chahiye (404 = file deploy nahi hui)
  if (req.method === 'GET' && req.query && req.query.ping) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, configured: !!process.env.FIREBASE_SERVICE_ACCOUNT });
  }
  let a;
  try { a = fb(); } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(500).json({ error: e.message }); }

  try {
    if (req.method === 'GET') {
      const id = String((req.query && req.query.id) || '');
      if (!/^[a-f0-9]{24}$/.test(id)) return res.status(404).end();
      const snap = await a.firestore().collection(COL).doc(id).get();
      if (!snap.exists) return res.status(404).end();
      const d = snap.data();
      const buf = Buffer.from(d.data || '', 'base64');
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Length', buf.length);
      return res.status(200).end(buf);
    }

    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      const m = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization || ''));
      if (!m) return res.status(401).json({ error: 'Login karo (token nahi mila).' });
      let user;
      try { user = await a.auth().verifyIdToken(m[1], true); }   // true = ban/revoked token reject
      catch (_) { return res.status(401).json({ error: 'Login expire ya account band hai. Dobara login karo.' }); }

      let buf;
      try { buf = await readBody(req); } catch (_) { return res.status(413).json({ error: 'Image bahut badi hai.' }); }
      if (!buf || !buf.length) return res.status(400).json({ error: 'Image nahi mili.' });
      if (buf.length > MAX) return res.status(413).json({ error: 'Image 700 KB se badi hai.' });
      if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return res.status(400).json({ error: 'Sirf JPEG image chalegi.' });

      const id = crypto.randomBytes(12).toString('hex');
      const col = a.firestore().collection(COL);
      await col.doc(id).set({ uid: user.uid, data: buf.toString('base64'), at: Date.now() });

      // purani pics saaf karo (sirf akhri KEEP rakho)
      try {
        const mine = await col.where('uid', '==', user.uid).get();
        const old = mine.docs.map(d => ({ ref: d.ref, at: (d.data() || {}).at || 0 })).sort((x, y) => y.at - x.at).slice(KEEP);
        await Promise.all(old.map(o => o.ref.delete()));
      } catch (_) {}

      return res.status(200).json({ id });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'Upload fail: ' + (e && e.message ? e.message : 'unknown') });
  }
};
