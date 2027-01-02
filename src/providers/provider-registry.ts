import type { ModelProviderName } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";
import { CloudflareWorkersAIProvider } from "./cloudflare-workers-ai.provider";
import { HybridProvider } from "./hybrid.provider";
import { OllamaProvider } from "./ollama.provider";
import { OpenAICompatibleProvider } from "./openai-compatible.provider";

function getLocalProvider(): ModelProvider {
  const baseUrl = process.env.ORION_LOCAL_MODEL_URL ?? "http://127.0.0.1:11434";
  const model = process.env.ORION_LOCAL_MODEL_NAME;
  const bridgeToken = process.env.ORION_LOCAL_BRIDGE_TOKEN;

  if (!model) {
    throw new Error("ORION_LOCAL_MODEL_NAME belum diatur.");
  }

  let isLoopback = false;
  try {
    const hostname = new URL(baseUrl).hostname;
    isLoopback = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    throw new Error("ORION_LOCAL_MODEL_URL harus berupa URL yang valid.");
  }

  if (!isLoopback && !bridgeToken) {
    throw new Error("ORION_LOCAL_BRIDGE_TOKEN wajib diatur untuk koneksi AI lokal melalui internet.");
  }

  return new OllamaProvider(baseUrl, model, bridgeToken);
}

function getCloudflareProvider(): ModelProvider {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const model = process.env.CLOUDFLARE_AI_MODEL ?? "@cf/google/gemma-4-26b-a4b-it";

  if (!accountId || !apiToken) {
    throw new Error("CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN wajib diatur untuk AI cadangan.");
  }

  return new CloudflareWorkersAIProvider(accountId, apiToken, model);
}

export function getModelProvider(): ModelProvider {
  const selected = (process.env.ORION_MODEL_PROVIDER ?? "external") as ModelProviderName;

  if (selected === "local") {
    return getLocalProvider();
  }

  if (selected === "hybrid") {
    return new HybridProvider(getLocalProvider(), getCloudflareProvider());
  }

  if (selected === "external") {
    const baseUrl = process.env.ORION_MODEL_BASE_URL;
    const apiKey = process.env.ORION_MODEL_API_KEY;
    const model = process.env.ORION_MODEL_NAME;

    if (!baseUrl || !apiKey || !model) {
      throw new Error(
        "Konfigurasi model eksternal belum lengkap. Atur ORION_MODEL_BASE_URL, ORION_MODEL_API_KEY, dan ORION_MODEL_NAME.",
      );
    }

    return new OpenAICompatibleProvider(baseUrl, apiKey, model);
  }

  throw new Error("ORION_MODEL_PROVIDER harus bernilai 'external', 'local', atau 'hybrid'.");
}
