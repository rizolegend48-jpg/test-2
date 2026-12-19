# RIZO-BOT

## Admin panel — `/admin`
- Page: `https://<tumhari-site>/admin` (login = bot ka `RIZO_PANEL_TOKEN`)
- Bot ka URL `servers.json` ke `"url"` se khud uthaya jata hai. Alag/multiple bot ho to Vercel Environment Variable `BOT_URLS` (comma se alag) set karo.
- Files: `admin.html`, `css/admin.css`, `js/admin.js`, `api/proxy.js`.
- `/admin` search engines se hidden hai (robots + noindex) aur service worker cache se bahar hai.

## Bot update
Bot ki taraf ka sab kuch ab `RIZO_MINI_BOT_v10-12.zip` (ya usse naye) mein pehle se hai: `lib/panel-store.js`, `lib/panel-api.js`, `lib/panel-users.js` aur `main.js` ki wiring. Kuch copy karne ki zaroorat nahi, sirf bot redeploy karo. `bot-update/` folder ab sirf purana reference hai, chaho to delete kar do.
Railway Variables mein `RIZO_PANEL_TOKEN` hona chahiye. Settings MongoDB mein save hoti hain. Poori checklist: `CONNECT.md`.

## Login + personal link (Firebase) — setup
1. **Project:** console.firebase.google.com > Add project (free Spark plan).
2. **Login on karo:** Build > Authentication > Get started > Sign-in method > **Email/Password** > Enable.
3. **Web app + keys:** Project settings (gear) > General > Your apps > Web (`</>`) > app banao. `firebaseConfig` se `apiKey` aur `projectId` copy karke `js/auth-config.js` mein daalo, `demo:false` rakho.
4. **Database:** Build > Firestore Database > Create database (production mode). Phir Rules tab mein `firebase/firestore.rules` ka text paste karke **Publish** karo.
5. **Authorized domains:** Authentication > Settings > Authorized domains mein apna Vercel domain add karo (zaroori ho sakta hai).
6. **Pic/Audio upload (optional):** Build > Storage > Get started. Agar tumhare project mein Storage ke liye Blaze plan maange to ye skip kar do: `storageBucket` khali chhodo aur site mein "link se badlo" chalta rahega. Storage on ho to Rules tab mein `firebase/storage.rules` paste karo aur bucket ka naam (jaise `your-project.firebasestorage.app`) `storageBucket` mein daalo. Limit 3 MB (site + rules dono check karte hain).

## Users tab (har user ko control)
- **Site accounts (Firebase):** Project settings > Service accounts > **Generate new private key** (JSON file). Us file ka poora text Vercel Environment Variable `FIREBASE_SERVICE_ACCOUNT` mein paste karo (kisi ko mat dikhao). Saath `PANEL_TOKEN` (= bot wala `RIZO_PANEL_TOKEN`) daalo, redeploy karo. `package.json` mein `firebase-admin` hai, Vercel khud install karega.
- Ban karne par account disable hota hai aur uske tokens revoke ho jate hain. Delete karne par uska Firestore data aur personal links bhi hat jate hain.
- **WhatsApp users (bot):** bot v10-12 mein pehle se juda hua hai (ban / unban / disconnect / remove / settings / message / broadcast). Kuch karna nahi.
