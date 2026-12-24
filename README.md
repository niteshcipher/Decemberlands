# Christmas Together 

A real-time, browser-based multiplayer 3D winter village built with **Next.js, React, TypeScript, Three.js, React Three Fiber, Drei, Zustand, Tailwind CSS, Web Audio API, and an in-memory Node.js WebSocket server** — **no database required**, with shareable **6-character room invite codes** (`?room=CODE`).

---

## Features

- **Shareable Room-Code Multiplayer (No Database)**: Host a fresh private room (`POST /api/rooms`), copy the invite link or 6-character code from the top-left HUD pill, and invite friends straight into your isolated room (synced players, tree ornaments, gifts, chat, dance invites, and music). Default public room is `WINTER`.
- **Proper Bench & Café Chair Sitting**: Walk up to any of the **8 plaza bench seats** or **4 Hearth & Pine Café bistro chairs** and press **`E`** (or tap Interact on mobile) to snap neatly onto the seat cushion facing outward (plaza) or inward toward the table (café), with 90° bent-knee seated posture. Press **`E`**, **`Space`**, or move to stand back up.
- **Defined Roblox-Style Male & Female Avatars**: Articulated blocky-rounded R15 proportions with distinct **Male** and **Female** silhouettes (broader shoulders vs contoured waist & flared coat hem), expressive eyes/brows/lashes/smile, **7 hairstyles** (`short`, `spiky`, `sidepart`, `wavy`, `bob`, `ponytail`, `bun`), zipper/button/belt details, chunky winter boots with bent-knee articulation, knitted scarf, coats/jackets/hoodies, Santa hat/beanie/earmuffs, glasses, and backpack.
- **Living 3D Winter Village**: Central Plaza, 18m collaborative Hero Christmas Tree (64 ornament slots + lighting celebration), 6 alpine cabins with chimney smoke, *Hearth & Pine* Café (hot cocoa), octagonal Dance Pavilion, Gift Exchange Kiosk (8 3D gifts with lid-pop opening), Snowy Pine Forest, Mirror Frozen Lake (ice-skating momentum), Santa’s Workshop (clock + sleigh + fireworks), Photo Booth (PNG postcard capture), and Starlight Wishing Well.
- **Dynamic Sky, Snow & Web Audio**: 24-hour GLSL sky cycle, Aurora Borealis, shooting stars, permanent Christmas night toggle, multi-density snowfall, snow footprints, and 6 procedural holiday/winter music arrangements + ambient sound mixer.

---

## Quick Start

```bash
pnpm install
```

Open two terminals in the project directory:

```bash
# Terminal 1 — In-memory room-code multiplayer server (port 4001)
pnpm run server

# Terminal 2 — Next.js frontend (port 3000)
pnpm run dev
```

Visit **http://localhost:3000**. Enter your display name, pick **Male** or **Female**, then either **Host New Room** (copies a shareable `?room=XXXXXX` link) or enter a friend's invite code!

---

## Controls

- **Desktop**: `WASD` / Arrows move · Mouse drag orbit camera · Scroll wheel zoom · `Shift` run · `Space` jump / stand up · `E` sit on chair/bench or interact
- **Mobile**: Virtual joystick · Right-side swipe camera · Contextual Sit/Interact, Run & Jump buttons

---

## Scripts

- `pnpm run dev` — Start Next.js development server
- `pnpm run server` — Start in-memory WebSocket multiplayer server (port 4001)
- `pnpm run typecheck` — Run TypeScript type checking
- `pnpm run build` — Build production Next.js bundle

---

## Production Deployment (Important for Live Multiplayer!)

> **Vercel / Netlify only host the Next.js frontend.** They do **not** run persistent WebSocket servers (`server/src/index.ts`). To make live multiplayer work online, deploy the **WebSocket server separately** and point the frontend env vars at it.

### Step 1 — Deploy the WebSocket Multiplayer Server
Use either:
- **Render** (uses [render.yaml](./render.yaml) automatically): connect your repo → create Web Service → copy the deployed URL (e.g. `https://christmas-together-ws.onrender.com`).
- **Railway / Fly.io / Docker** (uses [Dockerfile.server](./Dockerfile.server)):
  ```bash
  docker build -f Dockerfile.server -t christmas-ws .
  docker run -p 4001:4001 -e SESSION_SECRET=your-secret christmas-ws
  ```

### Step 2 — Deploy the Next.js Frontend (Vercel)
Set these two environment variables in your Vercel project settings (and redeploy):
```env
NEXT_PUBLIC_API_URL=https://christmas-together-ws.onrender.com
NEXT_PUBLIC_MULTIPLAYER_WS_URL=wss://christmas-together-ws.onrender.com/ws
```
*(If you only set `NEXT_PUBLIC_API_URL`, the client automatically derives the `wss://.../ws` endpoint!)*

Built-in production hardening includes `0.0.0.0` binding, `/` & `/api/health` load-balancer probes, **25s WebSocket ping/pong keepalive** (prevents proxy idle disconnects), safe socket sends, 64KB payload limit, graceful `SIGTERM` shutdown, and automatic cleanup of idle empty custom rooms after 1 hour.
