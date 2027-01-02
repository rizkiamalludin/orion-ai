import type { ChatMessage, ModelResult } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";

type CloudflareResult = {
  response?: string;
  choices?: Array<{ message?: { content?: string } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

type CloudflareEnvelope = {
  success?: boolean;
  errors?: Array<{ message?: string; code?: number }>;
  result?: CloudflareResult;
};

export class CloudflareWorkersAIProvider implements ModelProvider {
  readonly name = "cloudflare";

  constructor(
    private readonly accountId: string,
    private readonly apiToken: string,
    private readonly model: string,
  ) {}

  async generate(
    messages: readonly ChatMessage[],
    systemInstruction: string,
  ): Promise<ModelResult> {
    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.accountId}/ai/run/${this.model}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: [
              { role: "system", content: systemInstruction },
              ...messages,
            ],
            max_tokens: 1024,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(60_000),
        },
      );
    } catch {
      throw new Error("Cloudflare Workers AI tidak dapat dijangkau. Coba lagi nanti.");
    }

    const payload = (await response.json().catch(() => null)) as CloudflareEnvelope | null;

    if (!response.ok || payload?.success === false) {
      const apiMessage = payload?.errors?.[0]?.message;
      if (response.status === 401 || response.status === 403) {
        throw new Error("Cloudflare menolak autentikasi. Periksa token dan izin Workers AI Read serta Edit.");
      }
      if (response.status === 429) {
        throw new Error("Batas permintaan Cloudflare Workers AI tercapai. Coba lagi nanti.");
      }
      if (response.status === 400 && /quota|neurons|limit/i.test(apiMessage ?? "")) {
        throw new Error("Kuota harian Cloudflare Workers AI telah habis.");
      }
      throw new Error(apiMessage ?? "Cloudflare Workers AI gagal memproses permintaan.");
    }

    const result = payload?.result;
    const content =
      result?.choices?.[0]?.message?.content?.trim() ??
      result?.response?.trim();

    if (!content) {
      throw new Error("Cloudflare Workers AI mengembalikan jawaban kosong atau format yang tidak dikenal.");
    }

    return {
      content,
      model: this.model,
      usage: {
        inputTokens: result?.usage?.prompt_tokens,
        outputTokens: result?.usage?.completion_tokens,
      },
    };
  }
}
