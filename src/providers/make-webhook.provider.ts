import type { ChatMessage, ModelResult } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";

export class MakeWebhookProvider implements ModelProvider {
  readonly name = "make";

  constructor(private readonly webhookUrl: string) {}

  async generate(
    messages: readonly ChatMessage[],
    systemInstruction: string,
  ): Promise<ModelResult> {
    const transcript = messages
      .map((message) => {
        const role = message.role === "user" ? "PENGGUNA" : "ORION";
        return `${role}: ${message.content}`;
      })
      .join("\n\n");

    const message = [
      "KONTEKS TAMBAHAN ORION:",
      systemInstruction,
      "",
      "RIWAYAT PERCAKAPAN:",
      transcript,
      "",
      "Balas pesan terakhir dengan mempertimbangkan seluruh riwayat di atas.",
    ].join("\n");

    const response = await fetch(this.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });

    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? "Batas penggunaan webhook Make tercapai. Coba lagi nanti."
          : `Make gagal memproses permintaan (HTTP ${response.status}).`,
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    let content: string;

    if (contentType.includes("application/json")) {
      const data: unknown = await response.json();
      if (typeof data === "string") {
        content = data.trim();
      } else if (data && typeof data === "object" && "response" in data && typeof data.response === "string") {
        content = data.response.trim();
      } else if (data && typeof data === "object" && "reply" in data && typeof data.reply === "string") {
        content = data.reply.trim();
      } else {
        throw new Error("Format jawaban dari Make tidak dikenali.");
      }
    } else {
      content = (await response.text()).trim();
    }

    if (!content) {
      throw new Error("Make mengembalikan jawaban kosong.");
    }

    return {
      content,
      model: "ORION AI Agent (Make)",
    };
  }
}
