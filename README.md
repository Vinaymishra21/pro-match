# Wovnn

> **Ambition meets attraction.** Great connections aren't found — they're woven.

Wovnn is a professional-first dating app. Its one sharp differentiator: **you match
with people in your own profession first** — doctors meet doctors, engineers meet
engineers, designers meet designers. Exploring *other* professions is a deliberate,
paid unlock, so the core experience stays focused instead of infinite.

The name evokes *woven* — two threads, two lives, two careers woven together.

> The product is **Wovnn**; the repo/package is still named `pro-match` from before
> the rename.

---

## What's inside

A single repo with three deployables:

| Part | Path | Stack | Runs on |
|---|---|---|---|
| **Mobile app** | `src/` , `App.tsx` | React Native · Expo (SDK 54) · TypeScript | iOS / Android (EAS) |
| **API** | `backend/` | Node · Express · MongoDB (Mongoose) · Socket.IO | Render |
| **Admin panel** | `admin/` | Next.js | Render (optional) |

The design system is **PRISM**: every profession owns a signature gradient + emoji,
and the whole app tints itself to the profession you're viewing.

---

## Features

**Discovery & matching**
- Profession-first swipe deck (nearby, location-aware), themed per PRISM.
- Super Like ★ (standout like) and Boost ⚡ (front of the deck in your city).
- See-who-likes-you — blurred teasers on free, reveal one or all with Pro/credits.

**Real-time chat**
- Socket.IO messaging with **conversation openers** (riff on the match's profile
  prompts, or a canned icebreaker).
- **Read receipts**, **typing indicators**, **online / last-seen presence**,
  **unread badges** (per-match + live tab badge), and message **pagination**.

**Auth**
- Email/password, phone OTP, and **Google Sign-In** (Android).
- **Forgot-password** reset and **email verification** flows.

**Trust & safety**
- Human-reviewed profession verification (no self-serve blue ticks).
- Content filter for off-platform hand-offs / links / scam patterns, with a
  three-strike report/block system and photo-duplicate detection.
- Ban-evasion protection (blocked accounts can't return under a new number).

**Monetization**
- Profession-exploration gating (1 other profession/week free → Pro).
- Pro tiers + à-la-carte credits (Razorpay, currently stubbed).

**Admin** — Next.js dashboard for moderation queues, verification review, and stats.

---

## Quick start (one command) ⭐

From the project root:

```bash
npm install
npm run dev
```

That single command:

1. Starts **Docker** + a **MongoDB** container (`promatch-mongo`, auto-restarts on reboot).
2. **Seeds** demo data (profiles to swipe, people who like you, a ready match).
3. Starts the **backend** in the background (`http://<your-LAN-IP>:4000`).
4. Starts **Expo** in the foreground (QR code + keyboard shortcuts), with the
   dev-login bypass on and the API URL auto-pointed at your machine's LAN IP.

Then **scan the QR** with Expo Go (or press `a` / `i` for an emulator) and tap
**"Skip login (dev)"** on the Welcome screen. You land in as a demo *Software
Engineer* with everything populated.

> Press **Ctrl+C** once to stop Expo; the backend shuts down too. Backend logs
> stream to `/tmp/promatch-backend.log`.

### Variants

| Command | What it does |
|---|---|
| `npm run dev` | Mongo + **re-seeded** backend + Expo (fresh demo data each run) |
| `npm run dev:no-seed` | Same, but **keeps** existing DB data (your swipes/matches persist) |

### Requirements
- **Node 20+** and **Docker Desktop** (the script starts Docker for you).
- Physical phone: on the **same Wi-Fi** as this machine.

---

## Running pieces individually

```bash
# Backend only (expects Mongo already running)
npm run backend            # start
npm run backend:seeded     # seed + start
npm run seed               # just (re)seed

# Frontend only — set the API URL + dev bypass yourself
EXPO_PUBLIC_API_URL=http://<LAN-IP>:4000 EXPO_PUBLIC_DEV_BYPASS_AUTH=true npm start

# Admin panel
cd admin && npm install && npm run dev   # needs NEXT_PUBLIC_API_URL (see admin/.env.local.example)
```

The backend needs `MONGODB_URI` in `backend/.env` (copied from `.env.example` on
first `npm run dev`). Point it at any Mongo — a local `mongod`, the Docker
container, or a MongoDB Atlas cluster:

```
MONGODB_URI=mongodb://127.0.0.1:27017/promatch
```

---

## Project structure

```
├─ App.tsx, index.ts        # Expo entry
├─ app.json, eas.json       # Expo + EAS build config
├─ render.yaml              # Render Blueprint for the backend
├─ src/                     # Mobile app
│  ├─ screens/  components/  features/   # UI (auth, discover, chat, profile, …)
│  ├─ navigation/  context/  hooks/      # nav + AuthContext / UnreadContext
│  ├─ services/                          # apiService, socket, push
│  ├─ theme/                             # PRISM design system, light/dark
│  └─ constants/                         # api.ts (API URL), config.ts (flags)
├─ backend/src/             # API
│  ├─ controllers/ routes/ models/       # Express + Mongoose
│  ├─ realtime/io.js                     # Socket.IO (chat, presence, typing)
│  ├─ middleware/ utils/ config/         # auth guard, content filter, monetization
├─ admin/                   # Next.js admin dashboard
└─ scripts/dev.sh           # one-command dev launcher
```

---

## Configuration & stub layers

Several integrations run in **dev/stub mode** so the whole app works with no keys.
Flip them off in `backend/.env` once real providers are wired.

| Concern | Flag / file | Dev behavior | Go-live |
|---|---|---|---|
| **SMS OTP** | `AUTH_DEV_MODE` · `utils/sms.js` | OTP is `123456`, no SMS sent | wire a provider, set `false` |
| **Email** (reset / verify) | `AUTH_DEV_MODE` · `utils/email.js` | code returned in the API response | wire SendGrid/SES, set `false` |
| **Payments** | `BILLING_DEV_MODE` · Razorpay | `/billing/dev/grant` simulates purchases | add keys, set `false` |
| **Image uploads** | local disk | saved to `backend/uploads` (ephemeral on Render) | move to Cloudinary/S3 |
| **Google Sign-In** | `GOOGLE_WEB_CLIENT_ID` | endpoint returns 503 if unset | set the Web client ID |

Client-side flags:
- **API URL** ([src/constants/api.ts](src/constants/api.ts)): `EXPO_PUBLIC_API_URL`
  → Android-emulator loopback (`10.0.2.2`) → LAN fallback. `npm run dev` sets it.
- **Dev login bypass** ([src/constants/config.ts](src/constants/config.ts)): gated
  behind `EXPO_PUBLIC_DEV_BYPASS_AUTH=true`; production builds never show it.

---

## Deployment

- **Backend → Render.** `render.yaml` is a Blueprint (`New → Blueprint`). It runs
  only `backend/` (`rootDir: backend`), health-checks `/health`, and auto-generates
  `JWT_SECRET`. Set `MONGODB_URI` (Atlas) in the dashboard; keep `AUTH_DEV_MODE` /
  `BILLING_DEV_MODE` `true` until real providers are wired.
  - MongoDB Atlas: Network Access must allow `0.0.0.0/0` (Render has no fixed
    outbound IP on the free tier).
- **Mobile app → EAS Build.** `preview` profile builds an installable **APK**,
  `production` builds an **AAB** for the Play Store. The backend URL is baked in via
  `EXPO_PUBLIC_API_URL` in `eas.json`.
  ```bash
  eas build --platform android --profile preview
  ```
- **Admin → Render** (optional): a separate service, `rootDir: admin`, with
  `NEXT_PUBLIC_API_URL` pointing at the deployed API.

---

## Troubleshooting

- **"Network request failed" in the app** → backend isn't running, or the phone
  isn't on the same Wi-Fi. Re-run `npm run dev`; confirm the printed *API URL* opens
  in the phone's browser.
- **"Port 8081 already in use"** → the launcher clears stale Metro/backend
  processes; stop any Expo you started manually first.
- **Docker not reachable** → open Docker Desktop once, then re-run `npm run dev`.
- **Backend crash-loops on Render** → a required env var is missing (e.g.
  `JWT_SECRET`, `MONGODB_URI`); the server fails fast by design. Check the deploy log.
