/* Firebase login config (project: aman-md).
   Authentication > Sign-in method mein "Email/Password" ON hona chahiye, aur Firestore rules publish honi chahiye.
   Bot pic upload Storage ke bina chalta hai (site ka /api/pic, Vercel env FIREBASE_SERVICE_ACCOUNT chahiye).
   Music upload ke liye Firebase Storage on karo (billing chahiye) aur niche storageBucket likho; warna "link se badlo". */
window.RIZO_AUTH = {
  apiKey: 'AIzaSyA1PGCkSDmcuKGBbHBFyqhPv9Ity5ruFmU',
  projectId: 'aman-md',
  storageBucket: '',
  /* Demo login band hai (asli login chalta hai). */
  demo: false
};
