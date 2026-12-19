// Site (Firebase) accounts: list / ban / unban / delete.
// Vercel env: FIREBASE_SERVICE_ACCOUNT (service account JSON, poora ek hi value mein), PANEL_TOKEN (= bot wala RIZO_PANEL_TOKEN)
// Service account key sirf yahin (server par) rehti hai, browser ko kabhi nahi milti.
const crypto = require('crypto');
const same = (a, b) => { a = Buffer.from(String(a || '')); b = Buffer.from(String(b || '')); return a.length === b.length && crypto.timingSafeEqual(a, b); };

let admin = null;
function fb() {
  if (admin) return admin;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('Vercel mein FIREBASE_SERVICE_ACCOUNT set karo');
  let cred;
  try { cred = JSON.parse(raw); } catch (_) { throw new Error('FIREBASE_SERVICE_ACCOUNT sahi JSON nahi hai (key file ka poora text paste karo)'); }
  if (cred.private_key) cred.private_key = String(cred.private_key).replace(/\\n/g, '\n');
  const a = require('firebase-admin');
  if (!a.apps.length) a.initializeApp({ credential: a.credential.cert(cred) });
  admin = a;
  return admin;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { PANEL_TOKEN } = process.env;
  if (!PANEL_TOKEN) return res.status(500).json({ error: 'Vercel mein PANEL_TOKEN (bot wala RIZO_PANEL_TOKEN) set karo' });
  if (!same(req.headers['x-panel-token'], PANEL_TOKEN)) return res.status(401).json({ error: 'Token galat hai' });

  let a;
  try { a = fb(); } catch (e) { return res.status(500).json({ error: e.message }); }
  try {
    if (req.method === 'GET') {
      const r = await a.auth().listUsers(200);
      const users = r.users.map(u => ({ id: u.uid, email: u.email, created: u.metadata.creationTime, last: u.metadata.lastSignInTime, banned: !!u.disabled }))
        .sort((x, y) => new Date(y.created || 0) - new Date(x.created || 0));
      return res.json({ users });
    }
    if (req.method === 'POST') {
      const { id, action } = req.body || {};
      if (!/^[A-Za-z0-9_-]{6,128}$/.test(id || '') || !['ban', 'unban', 'delete'].includes(action)) return res.status(400).json({ error: 'Bad request' });
      if (action === 'ban') { await a.auth().updateUser(id, { disabled: true }); await a.auth().revokeRefreshTokens(id); }
      else if (action === 'unban') await a.auth().updateUser(id, { disabled: false });
      else {
        await a.auth().deleteUser(id);
        try { // us user ka data bhi saaf: users/{uid} aur uske personal links
          const db = a.firestore();
          await db.doc('users/' + id).delete();
          const links = await db.collection('bot_links').where('user_id', '==', id).get();
          await Promise.all(links.docs.map(d => d.ref.delete()));
        } catch (_) {}
      }
      return res.json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { res.status(502).json({ error: 'Firebase error: ' + (e.message || e) }); }
};
