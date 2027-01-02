import type { ChatMessage, ModelResult } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";

type OllamaResponse = {
  model?: string;
  message?: { content?: string };
  prompt_eval_count?: number;
  eval_count?: number;
};

export class OllamaProvider implements ModelProvider {
  readonly name = "local";

  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly bridgeToken?: string,
  ) {}

  async generate(
    messages: readonly ChatMessage[],
    systemInstruction: string,
  ): Promise<ModelResult> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this.bridgeToken) {
      headers.Authorization = `Bearer ${this.bridgeToken}`;
    }

    let response: Response;
    try {
      response = await fetch(
        `${this.baseUrl.replace(/\\/+$/, "")}/api/chat`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: this.model,
            stream: false,
            messages: [
              { role: "system", content: systemInstruction },
              ...messages,
            ],
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(130_000),
        },
      );
    } catch {
      throw new Error(
        "Mesin AI lokal tidak dapat dijangkau. Pastikan laptop menyala, Ollama aktif, dan tunnel ORION berjalan.",
      );
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("Autentikasi koneksi AI lokal gagal. Periksa token bridge ORION.");
      }
      if (response.status === 429) {
        throw new Error("Model lokal sedang sibuk. Coba lagi sebentar.");
      }
      throw new Error("Ollama gagal memproses permintaan. Periksa status model lokal.");
    }

    const data = (await response.json()) as OllamaResponse;
    const content = data.message?.content?.trim();

    if (!content) {
      throw new Error("Model lokal mengembalikan jawaban kosong.");
    }

    return {
      content,
      model: data.model ?? this.model,
      usage: {
        inputTokens: data.prompt_eval_count,
        outputTokens: data.eval_count,
      },
    };
  }
}
