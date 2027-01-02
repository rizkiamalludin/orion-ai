import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const provider = process.env.ORION_MODEL_PROVIDER ?? "external";
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  let modelConfigured = false;
  if (provider === "local") {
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

    modelConfigured = Boolean(modelName && modelUrl && (loopback || bridgeToken));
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
    localConnection: provider === "local"
      ? modelConfigured ? "configured_not_connectivity_tested" : "setup_required"
      : null,
  });
}
