import type { ChatMessage, ModelResult } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";

type ProviderFactory = () => ModelProvider;

export class HybridProvider implements ModelProvider {
  readonly name = "hybrid";

  constructor(
    private readonly localFactory: ProviderFactory,
    private readonly cloudFactory: ProviderFactory,
  ) {}

  async generate(
    messages: readonly ChatMessage[],
    systemInstruction: string,
  ): Promise<ModelResult> {
    try {
      const local = this.localFactory();
      return await local.generate(messages, systemInstruction);
    } catch (localError) {
      try {
        const cloud = this.cloudFactory();
        return await cloud.generate(messages, systemInstruction);
      } catch (cloudError) {
        const localMessage =
          localError instanceof Error ? localError.message : "Kesalahan AI lokal tidak diketahui.";
        const cloudMessage =
          cloudError instanceof Error ? cloudError.message : "Kesalahan AI cloud tidak diketahui.";

        throw new Error(
          `AI lokal tidak tersedia (${localMessage}). AI cloud juga gagal (${cloudMessage}).`,
        );
      }
    }
  }
}
