import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const provider = process.env.ORION_MODEL_PROVIDER ?? "external";
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  const cloudflareConfigured = Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID &&
    process.env.CLOUDFLARE_API_TOKEN,
  );

  let localConfigured = false;
  if (provider === "local" || provider === "hybrid") {
    const modelUrl = process.env.ORION_LOCAL_MODEL_URL ?? "http://127.0.0.1:11434";
    const modelName = process.env.ORION_LOCAL_MODEL_NAME;
    const bridgeToken = process.env.ORION_LOCAL_BRIDGE_TOKEN;
    let loopback = false;

    try {
      const hostname = new URL(modelUrl).hostname;
      loopback = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
    } catch {
      loopback = false;
    }

    localConfigured = Boolean(modelName && modelUrl && (loopback || bridgeToken));
  }

  let modelConfigured = false;
  if (provider === "local") {
    modelConfigured = localConfigured;
  } else if (provider === "hybrid") {
    // The local model is optional in hybrid mode; Cloudflare is the required fallback.
    modelConfigured = cloudflareConfigured;
  } else if (provider === "external") {
    modelConfigured = Boolean(
      process.env.ORION_MODEL_BASE_URL &&
      process.env.ORION_MODEL_API_KEY &&
      process.env.ORION_MODEL_NAME,
    );
  }

  return NextResponse.json({
    service: "ORION AI",
    status: "ok",
    readiness: modelConfigured && supabaseConfigured ? "configured" : "setup_required",
    core: modelConfigured ? "configured" : "awaiting_provider",
    provider,
    modelConfigured,
    supabaseConfigured,
    localConnection: provider === "local" || provider === "hybrid"
      ? localConfigured ? "configured_not_connectivity_tested" : provider === "hybrid" ? "optional_not_configured" : "setup_required"
      : null,
    cloudflareFallback: provider === "hybrid"
      ? cloudflareConfigured ? "configured_not_connectivity_tested" : "setup_required"
      : null,
  });
}
