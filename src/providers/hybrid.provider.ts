import type { ChatMessage, ModelResult } from "@/types/chat";
import type { ModelProvider } from "./provider.interface";

export class HybridProvider implements ModelProvider {
  readonly name = "hybrid";

  constructor(
    private readonly local: ModelProvider,
    private readonly cloud: ModelProvider,
  ) {}

  async generate(
    messages: readonly ChatMessage[],
    systemInstruction: string,
  ): Promise<ModelResult> {
    try {
      return await this.local.generate(messages, systemInstruction);
    } catch {
      return this.cloud.generate(messages, systemInstruction);
    }
  }
}
