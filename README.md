# ORION AI

ORION AI is a single-assistant web application built with Next.js App Router, React 19, TypeScript, and Tailwind CSS v4. Its TypeScript Core Engine supports external OpenAI-compatible providers and local Ollama models through a shared adapter interface.

## Requirements

- Node.js 22 or later
- A dedicated Supabase project for ORION AI
- One configured model provider

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Environment

Configure Supabase using the project's URL and publishable key:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Choose one model provider.

External OpenAI-compatible API:

```env
ORION_MODEL_PROVIDER=external
ORION_MODEL_BASE_URL=
ORION_MODEL_API_KEY=
ORION_MODEL_NAME=
```

Local Ollama on the same machine as the Next.js server:

```env
ORION_MODEL_PROVIDER=local
ORION_LOCAL_MODEL_URL=http://127.0.0.1:11434
ORION_LOCAL_MODEL_NAME=
```

Provider secrets must remain server-side. Never prefix them with NEXT_PUBLIC_, commit them, or expose a Supabase service-role key to the browser.

## Use a laptop-hosted Ollama model from the internet

Vercel cannot reach `127.0.0.1` on your laptop. For laptop + internet access, run the authenticated local bridge on the laptop and publish only that bridge through an outbound HTTPS tunnel. Do not expose Ollama port 11434 directly.

1. Install Ollama on the laptop, start it, download a model that fits the laptop, and confirm `ollama list` shows the model.
2. Generate a private bridge token in PowerShell:

   ```powershell
   [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   ```

3. In the terminal that will run the bridge, set the generated value and start the bridge:

   ```powershell
   $env:ORION_LOCAL_BRIDGE_TOKEN = "PASTE_YOUR_PRIVATE_TOKEN"
   npm run local-bridge
   ```

   The bridge listens only on `127.0.0.1:11435`, validates the bearer token, limits request bodies, and forwards only chat requests to Ollama at `127.0.0.1:11434`.

4. Install Cloudflare Tunnel (`cloudflared`) and, in another terminal, start a temporary HTTPS tunnel for testing:

   ```powershell
   cloudflared tunnel --url http://127.0.0.1:11435
   ```

   Copy the HTTPS hostname printed by cloudflared. The temporary hostname can change when the tunnel restarts. For continuous use, configure a named Cloudflare Tunnel and a stable hostname.

5. In Vercel project environment variables, set these server-side values for Preview (and Production only when explicitly ready):

   ```env
   ORION_MODEL_PROVIDER=local
   ORION_LOCAL_MODEL_URL=https://YOUR-TUNNEL-HOSTNAME
   ORION_LOCAL_MODEL_NAME=YOUR_OLLAMA_MODEL_NAME
   ORION_LOCAL_BRIDGE_TOKEN=THE_SAME_PRIVATE_TOKEN
   ```

6. Redeploy the Preview environment. Keep the laptop awake, Ollama running, and the tunnel running while using the website. If the laptop sleeps or disconnects, the local model will be unavailable.

The bridge token must be kept private on both the laptop and Vercel. Never place it in browser code, a `NEXT_PUBLIC_` variable, a committed file, or a chat message. The bridge's `/health` endpoint reports only bridge process status; it does not prove the model is loaded.

## Database

The initial schema and Row Level Security policies are in:

`supabase/migrations/202612250001_orion_initial_schema.sql`

Apply this migration only to a dedicated ORION Supabase project after verifying the target project. Do not apply it to the separate ASTRA project.

## Authentication

The current sign-in flow uses Supabase email OTP. Configure the Supabase Auth site URL and redirect allow-list to include the local and deployed ORION URLs, including `/auth/callback`.

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```

GitHub Actions runs these checks on the foundation branch and pull requests to main.

## Current scope

The current foundation includes authentication scaffolding, persisted chat history, user-controlled memory endpoints, a TypeScript orchestrator, intent/context handling, provider adapters, and a tool registry foundation.

Web search, file analysis, image/video generation, and social publishing still require their dedicated tool integrations. Social publishing must require explicit user approval. Do not treat an unimplemented capability as active.

## Deployment

Deploy through Vercel after the dedicated Supabase project, environment variables, and model provider are configured. Test the preview deployment before promoting it to production.
