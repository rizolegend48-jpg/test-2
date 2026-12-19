# Site + Bot connect — checklist

Dono zips ek dusre ke saath match karte hain (route aur field names test kiye gaye). Bas ye 4 cheezein sahi rakho.

## 1. Bot (Railway) — RIZO_MINI_BOT_v10-12.zip
- `MONGODB_URI`, `OWNER_NUMBER`, `RIZO_PANEL_TOKEN=<lamba random token>` (zaroori)
- `SITE_URL` / `PAIR_URL` = tumhari Vercel site ka link (menu mein pair link wahi dikhega)
- Redeploy karo

## 2. Site (Vercel) — RIZO_MINI_VERCEL.zip
- `servers.json` ka `url` = tumhari Railway app ka link (abhi bhi wahi hai jo tumne diya)
- Admin panel ke liye kuch env nahi chahiye: `/admin` par login token = bot ka `RIZO_PANEL_TOKEN`
- Site accounts (Users tab > Site accounts) ke liye Vercel env: `FIREBASE_SERVICE_ACCOUNT` aur `PANEL_TOKEN` (= bot wala `RIZO_PANEL_TOKEN`, bilkul same)
- Alag/multiple bots ho to Vercel env `BOT_URLS` (comma se alag)
- **Bot pic upload**: pehle bot (Railway) ke `/api/pic` par jata hai (login ka Firebase token verify hota hai, image bot ke MongoDB mein), bot na mile to site ke `/api/pic` par. Is liye sirf bot ka naya zip deploy hona chahiye; Vercel mein kuch set karna zaroori nahi (`api/pic.js` + `FIREBASE_SERVICE_ACCOUNT` sirf backup raasta hai). Music upload ke liye Storage chahiye, warna "link se badlo".

## 3. Firebase (login / personal link)
- Authentication > Email/Password ON, Authorized domains mein Vercel domain
- Firestore rules: `firebase/firestore.rules` publish karo

## 4. Jo kaise juda hai
| Site | Bot |
|---|---|
| index (pair code) `/code`, `/status`, `/ping`, `/api/server-info` | bot ke wahi routes (CORS khula) |
| index (QR login) `/code?mode=qr` aur `/qr?id=` | bot ke wahi routes |
| pair page se `settings` (naam, pic, music) | bot `session-brand` mein save, code use hone par lagta hai |
| `/admin` > Dashboard, Logs, Bot Settings | `/api/panel/metrics`, `logs`, `settings`, `reset`, `follow-now` |
| `/admin` > Users (WhatsApp) | `/api/panel/users`, `user`, `broadcast` |
| `/admin` > Users (Site accounts) | Vercel `/api/accounts` (Firebase), bot se alag |
| Bot pic upload (pairing site) | bot `/api/pic` (MongoDB `botpics`), backup: Vercel `/api/pic` |
