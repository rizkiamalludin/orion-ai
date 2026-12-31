# ORION AGENT 2.0 Beta — Android Architecture

## Product boundary

The existing Next.js ORION AI web application remains intact. The Android app is a separate native client in `android/`. Both clients may use the ORION Core Engine through a server-side API; the Android app must not contain provider secrets.

## Layers

1. **Intelligence layer** — existing ORION AI chat experience and Core Engine connection.
2. **API boundary** — authenticated HTTPS requests, strict request validation, rate limits, and a typed command contract. The server proposes actions; it never directly controls the phone.
3. **Android interaction layer** — native Kotlin application. Each capability is implemented separately and enabled only after the user grants the relevant Android permission.
4. **Action policy** — allowlisted actions only. High-impact actions require a clear preview and explicit user confirmation. The emergency stop disables pending and future automation work.
5. **Audit trail** — local, privacy-conscious action history with user-visible status.

## Android compatibility

- Minimum Android version: Android 9 (API 28).
- Compile SDK: 35.
- Target SDK: 35.
- Kotlin/JVM target: 17.
- The initial app deliberately does not request overlay, accessibility, microphone, contacts, SMS, or file-management permissions.

## Initial data flow

1. User enters a request in the Android app.
2. The app sends the request over HTTPS to the ORION API.
3. The AI returns either a normal response or a structured action proposal.
4. The app validates the proposal against a local allowlist.
5. The user reviews and confirms any action that requires confirmation.
6. The native executor performs only the approved action and records the outcome.

## Planned implementation stages

- Stage 1: native Android project scaffold and repeatable CI build.
- Stage 2: authenticated chat API client and connection/error states.
- Stage 3: safe app-launch actions using Android intents.
- Stage 4: explicit Accessibility Service with a persistent disclosure and emergency stop.
- Stage 5: overlay and voice input, each behind runtime/system permissions.
- Stage 6: bounded background work, history, and final device testing.

## Safety and security requirements

- No hidden control, stealth persistence, permission bypass, or background recording.
- Never execute arbitrary code or arbitrary AI-generated shell commands.
- Accessibility actions must be constrained to user-visible, allowlisted tasks.
- Sensitive or irreversible actions require a user confirmation step.
- Secrets stay on the server; Android stores only short-lived user-scoped credentials when needed.
- The user can stop automation immediately.

## Current scaffold status

The Android module currently contains only a launchable placeholder activity. No device-control service or AI execution capability is active yet.
