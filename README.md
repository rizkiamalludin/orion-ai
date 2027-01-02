# ORION AI

ORION AI is a single-assistant web application built with Next.js App Router, React 19, TypeScript, and Tailwind CSS v4. Its TypeScript Core Engine supports external OpenAI-compatible providers, local Ollama models, and a hybrid local-first provider with Cloudflare Workers AI fallback.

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

### Hybrid local-first AI (recommended)

The hybrid provider tries laptop-hosted Ollama first. If the local endpoint is unavailable or returns an error, ORION falls back to Cloudflare Workers AI.

```env
ORION_MODEL_PROVIDER=hybrid

# Ollama endpoint; when hosted on your laptop, use the secure bridge tunnel URL.
ORION_LOCAL_MODEL_URL=https://YOUR-TUNNEL-HOSTNAME
ORION_LOCAL_MODEL_NAME=YOUR_OLLAMA_MODEL_NAME
ORION_LOCAL_BRIDGE_TOKEN=YOUR_PRIVATE_BRIDGE_TOKEN

# Cloudflare Workers AI fallback
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_AI_MODEL=@cf/google/gemma-4-26b-a4b-it
```

The default fallback model is `@cf/google/gemma-4-26b-a4b-it`. Confirm current free-plan availability and model limits in the Cloudflare model catalog before changing it. Workers AI's Free plan currently includes 10,000 Neurons per day; usage above that limit fails on the Free plan. Some models require a paid plan.

Create a Cloudflare API token scoped to the intended account with **Workers AI - Read** and **Workers AI - Edit** permissions. Keep `CLOUDFLARE_API_TOKEN` server-side in Vercel; never expose it through a `NEXT_PUBLIC_` variable, commit it, or paste it into chat.

### Local Ollama only

```env
ORION_MODEL_PROVIDER=local
ORION_LOCAL_MODEL_URL=http://127.0.0.1:11434
ORION_LOCAL_MODEL_NAME=
```

### External OpenAI-compatible provider

```env
ORION_MODEL_PROVIDER=external
ORION_MODEL_BASE_URL=
ORION_MODEL_API_KEY=
ORION_MODEL_NAME=
```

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

5. In Vercel project environment variables, set the local endpoint and bridge token as server-side values. Do not use `NEXT_PUBLIC_` variables.
6. Keep the laptop awake, Ollama running, and the tunnel running while using the local model. When the laptop sleeps or disconnects, hybrid mode automatically attempts Cloudflare Workers AI instead.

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
