# CR7 — Football Universe

An original browser-based football game universe for Android and desktop.

## Product direction
- Original CR7 identity and cinematic entry.
- Responsive Arabic RTL game hub.
- Three.js WebGL 3D match prototype at \`/play\`.
- Player collection, squads, events, transfer market, competitions, store and progression.
- Original visual identity and original/appropriately licensed assets; no copied FIFA/EA branding or protected assets.
- GitHub is the source of truth, Vercel serves preview deployments, and Supabase is reserved for secure player/account progression data.

## Development
\`\`\`bash
npm install
npm run dev
\`\`\`

## Current implementation
- \`/\`: cinematic intro.
- \`/login\`: existing phone/password account flow.
- \`/hub\`: game hub and navigation.
- \`/play\`: first interactive 3D football sandbox, with a pitch, two demo teams, player movement, pass/shoot actions, score, clock, keyboard input and mobile touch controls.
- \`docs/PROJECT-MAP.md\`: full product and screen map.
- \`docs/IMPLEMENTATION-PLAN.md\`: implementation milestones, code structure, design rules and limitations.

## Important scope note
The first 3D sandbox is a technical prototype, not a finished 11-v-11 simulation and not online multiplayer. The next milestones are a coherent match-state engine, player switching, better ball physics, goalkeeper behavior, team AI, then persistent CR7 data and server-authoritative online play.

## Data safety
The connected Supabase project currently contains existing profile/security tables and is also used by another project. No CR7 game tables are created by this foundation change. CR7 tables must be separately designed, prefixed, protected by RLS, and reviewed before any migration is applied. Never expose service-role credentials in the browser.

## Device behavior
The UI is responsive for phones and desktop. Mobile play uses touch controls; desktop play uses WASD/arrow keys, Space to pass and Enter to shoot. Browser fullscreen and orientation behavior remain device-dependent.
