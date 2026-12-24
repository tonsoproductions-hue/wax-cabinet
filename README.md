# Vinyl Cabinet

A vinyl collection app with eight looks. Studio opens by default with a
sleeve gallery and light and dark modes. Classic iPod, Wood Hi-Fi, Silver Receiver,
Diner Jukebox, Liner Notes, Scrapbook and Petal Diary are
available in Settings. Photograph a record cover and Claude identifies it.
Choose a pressing from Discogs to save the tracklist and price in your crate.
Browse the list or flip through covers, shuffle to pick something to play,
export to CSV and share a read-only link.

Runs as a website on Vercel and as an iPhone app (Capacitor) from the same code.

## Develop

```bash
cp .env.example .env.local   # then fill in the keys
npm install
npm run dev                  # http://localhost:3000  (add ?demo for a sample crate)
```

| Command | What it does |
|---|---|
| `npm run dev` | website + API locally |
| `npm run lint` | ESLint |
| `npm run build` | production web build (what Vercel runs) |
| `npm run build:ios` | static bundle for the app, synced into `ios/` |
| `npm run ios:open` | open the Xcode project |

## Layout

| Path | |
|---|---|
| `components/VinylApp.js` | the app shell: tabs, auth state, data loading (`app/app/page.js` on the website, `app/page.js` in the iOS build) |
| `components/Landing.js`, `lib/landing.js`, `app/landing.css` | the website's home page at `/`; the app itself is `components/VinylApp.js`, at `/app` |
| `components/Onboarding.js` | welcome, first-record prompt, loading placeholder and the demo's banner |
| `lib/images.js` | resizes and rotates cover photos on the device; `uploadCover` in `lib/supabase.js` sends them straight to storage |
| `lib/demo-albums.json` | the demo crate; rebuild with `node --env-file=.env.local scripts/build-demo.mjs` |
| `components/` | Albums list, Now Playing, Import, Settings, Gallery, nano, turntable and jukebox |
| `app/api/*/route.server.js` | server routes (left out of the iOS build) |
| `lib/themes.js`, `app/themes/` | swappable looks (Studio, Classic iPod, Wood Hi-Fi, Silver Receiver, Diner Jukebox, Liner Notes, Scrapbook, Petal Diary); Settings → Appearance |
| `docs/DESIGN.md`, `app/design/` | shared design rules, tokens, type and document styles |
| `app/(info)/` | help and legal pages |
| `lib/vision.js` | cover identification: cheapest model first, configurable via `VISION_MODELS` |
| `lib/models.js`, `components/ModelPicker.js` | Settings → Scan Model: Auto / Fast / Balanced / Most Accurate; limit with `SCAN_MODES` |
| `app/(info)/pages.js` | the list of help and legal pages (support, FAQ, AI, privacy, terms, acceptable use, cookies, accessibility, delete account) |
| `lib/native.js` | Capacitor bridges (haptics, share, files, sign-in links) with web fallbacks |
| `supabase/` | `schema.sql` for a fresh project, `migrations/` for the live one |
| `ios/` | Capacitor iOS project |
| `docs/LAUNCH.md` | App Store and scaling runbook |
| `docs/APP_PRIVACY.md` | App Store Connect privacy answers |
