import type { ModelProviderName } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";
import { OllamaProvider } from "./ollama.provider";
import { OpenAICompatibleProvider } from "./openai-compatible.provider";

export function getModelProvider(): ModelProvider {
  const selected = (process.env.ORION_MODEL_PROVIDER ?? "external") as ModelProviderName;

  if (selected === "local") {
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

  throw new Error("ORION_MODEL_PROVIDER harus bernilai 'external' atau 'local'.");
}
