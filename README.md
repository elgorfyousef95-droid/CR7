# CR7 — Football Universe

A new original football game universe inspired by modern football video games.

## Product direction
- Cinematic intro and responsive landscape-first game shell.
- Player collection, squads, events, transfer market, competitions, store and progression.
- Original visual identity and original game assets; no copied FIFA/EA licensed content.
- Next.js App Router frontend, Vercel hosting, and a separate Supabase backend planned.

## Development
```bash
npm install
npm run dev
```

## Current foundation
The first UI foundation includes a cinematic entry screen, responsive Arabic RTL dashboard, section navigation, player spotlight cards, player hub, and PWA manifest configured for landscape display. Game simulation, real player/team data, accounts, multiplayer, and database-backed economy are subsequent implementation phases.

## Device behavior
The app disables browser zoom through its viewport configuration and requests landscape orientation for installed PWA use. Browsers may ignore orientation locks unless the app is installed or fullscreen and the device permits it.
