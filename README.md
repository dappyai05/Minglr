# Minglr — Your Calm Gemini Pocket Wingman for Networking Events

Minglr turns intimidating networking events into calm, purposeful conversations. Upload any raw event guest list and your personal goals, and **Gemini** transforms it into prioritized matches, vibe-matched conversation openers, a real-time pocket live coach, and instant post-chat contact cards with ready-to-send LinkedIn follow-ups.

## How Gemini Powers Minglr

1. **Discovery (`/discover`)** — Upload an Excel/CSV guest list, image, or pasted text. **Gemini** parses attendees against your profile/resume and classifies the room into **Direct Matches** and **Super-Connectors**, with clear reasons why each person is worth meeting.
2. **Preparation (`/prep`)** — For every match, **Gemini** generates vibe-matched conversation openers (*Relaxed*, *Natural*, *Polished*) and a structured 5-part conversation flow (*Opening → Exploration → Connection → Opportunity → Closing*).
3. **Practice & Live Coach (`/practice`)** — Rehearse with an AI persona before walking in, or use the **Live Pocket Wingman** at the venue (e.g., *Near coffee bar*, *Having lunch*, *Standing alone*) where **Gemini** reads the room and gives a situational opener, pivot, and graceful exit—paired with a **Gentle 5-Min Breather** simulated phone ring.
4. **Connection (`/contacts`)** — Record a quick post-chat voice memo. **Gemini** processes the audio directly into a structured Contact Card, drafts a personalized LinkedIn follow-up message, and schedules a reconnect nudge.

## Tech Stack

- **AI:** Google Gemini 4 (`gemini-4-hydrogen` via `@google/genai`) + Gemini Audio understanding
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Persistence & Auth (Optional):** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) + local storage fallback
- **Deployment:** Google Cloud Run (Docker standalone build)

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy the example environment file and add your keys:
   ```bash
   cp .env.local.example .env.local
   ```
   - `GEMINI_API_KEY` *(required)* — get a free key at [Google AI Studio](https://aistudio.google.com/apikey)
   - `SERPER_API_KEY` *(optional)* — auto-find attendee profile photos
   - `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(optional)* — cloud sync & Google Sign-In
3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). A synthetic sample event spreadsheet (`sample-marketing-finance-event.xlsx`) is included for testing.

## Deploying to Google Cloud Run

This repository includes a production `Dockerfile` configured for Cloud Run on port `8080`.

1. In **Google Cloud Console → Cloud Run**, click **Create Service** → **Continuously deploy from a repository** and select this GitHub repository (Build type: **Dockerfile**).
2. Under **Variables & Secrets**, add `GEMINI_API_KEY` (and optionally `SERPER_API_KEY`).
3. Allow unauthenticated invocations so judges and users can access the live demo URL.

## License

Released under the [MIT License](./LICENSE).
