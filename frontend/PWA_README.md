# Triple Win - PWA Setup Guide

## Quick Start

### 1. Generate PWA Icons

```bash
cd frontend
npm install -D sharp
node scripts/generate-icons.js
```

This creates:
- `assets/images/icon-192.png` (192x192)
- `assets/images/icon-512.png` (512x512)
- `assets/images/favicon.png`

### 2. Run in Development

```bash
yarn web
```

This opens the app in your browser at `http://localhost:8081`

### 3. Test PWA Features

Open Chrome DevTools (F12) and check:

**Application Tab:**
- Service Worker: Should show "Status: Activated and is running"
- Manifest: Should show app details without errors
- Cache Storage: Should show cached files

**Console:**
- Should see: `[SW] Service Worker registered`

## Build for Production

### Build Web PWA

```bash
yarn expo export --platform web
```

Output will be in `dist/` folder.

### Deploy to Vercel (Recommended)

```bash
cd dist
npx vercel --prod
```

### Deploy to Netlify

```bash
cd dist
npx netlify deploy --prod --dir=.
```

## PWA Features

| Feature | Status | Notes |
|---------|--------|-------|
| Offline Support | ✅ | Service worker caches static assets |
| Install Prompt | ✅ | Shows after 10 seconds on web |
| App Manifest | ✅ | Enables "Add to Home Screen" |
| Standalone Mode | ✅ | Full screen without browser chrome |
| Shortcuts | ✅ | Quick access to Home, Bets, Wallet |
| Push Notifications | 🔄 | Ready, needs backend setup |

## Manual Testing Checklist

- [ ] Install banner appears after 10 seconds
- [ ] Click "Install" installs the app
- [ ] App opens in standalone mode (no browser UI)
- [ ] App works offline (no internet)
- [ ] App re-installs correctly if deleted

## Troubleshooting

### Install Prompt Not Showing

1. Check if running on HTTPS (required for PWA)
2. Check if not already installed (check display-mode: standalone)
3. Clear site data and refresh

### Service Worker Not Registering

1. Check console for errors
2. Verify sw.js is accessible at `/sw.js`
3. Clear cache and register again

### Icons Not Showing

1. Verify icon files exist in `assets/images/`
2. Check manifest.json references correct paths
3. Hard refresh (Ctrl+Shift+R)

## Files Modified/Created

| File | Purpose |
|------|---------|
| `app.json` | PWA configuration |
| `public/manifest.json` | Web App Manifest |
| `public/sw.js` | Service Worker |
| `app/components/InstallPrompt.tsx` | Install banner UI |
| `hooks/usePWA.ts` | PWA hooks |
| `app/_layout.web.tsx` | Web meta tags |
| `scripts/generate-icons.js` | Icon generator |
