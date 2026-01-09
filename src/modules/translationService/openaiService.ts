/**
 * OpenAI 兼容翻译服务实现
 */

import { apiClient } from "../../utils/apiClient";
import type {
  ITranslationService,
  CostEstimate,
  OpenAIConfig,
} from "../../types/translation";

/**
 * OpenAI 兼容翻译服务
 * 支持 OpenAI、Azure OpenAI、以及其他兼容 OpenAI API 的服务
 */
export class OpenAITranslationService implements ITranslationService {
  readonly name = "OpenAI Compatible";

  // LLM 通常支持所有主要语言
  readonly supportedLanguages = ["*"];

  private config: OpenAIConfig;

  constructor(config: OpenAIConfig) {
    this.config = {
      temperature: 0.3,
      maxTokens: 2000,
      ...config,
    };
  }

  /**
   * 翻译文本
   */
  async translate(
    texts: string[],
    targetLang: string,
    sourceLang?: string,
  ): Promise<string[]> {
    if (texts.length === 0) {
      return [];
    }

    const results: string[] = [];

    try {
      ztoolkit.log(
        `[OpenAI] Translating ${texts.length} texts to ${targetLang}...`,
      );

      // 构建系统提示词
      const systemPrompt =
        this.config.systemPrompt ||
        this.buildSystemPrompt(targetLang, sourceLang);

      // 逐个翻译（也可以批量，但需要注意 token 限制）
      for (const text of texts) {
        const translation = await this.translateSingle(text, systemPrompt);
        results.push(translation);
      }

      ztoolkit.log(`[OpenAI] Translation successful`);
      return results;
    } catch (error) {
      ztoolkit.log("[OpenAI] Translation error:");
      ztoolkit.log("[OpenAI] Error type:", typeof error);
      ztoolkit.log("[OpenAI] Error name:", (error as Error)?.name);
      ztoolkit.log("[OpenAI] Error message:", (error as Error)?.message);
      ztoolkit.log("[OpenAI] Error stack:", (error as Error)?.stack);
      try {
        ztoolkit.log("[OpenAI] Error JSON:", JSON.stringify(error, null, 2));
      } catch (e) {
        ztoolkit.log("[OpenAI] Error object:", error);
      }
      const msg = (error as Error).message;
      let friendlyError = `OpenAI 翻译失败：${msg}`;

      if (
        msg.includes("API request failed") ||
        msg.includes("401") ||
        msg.includes("Unauthorized")
      ) {
        friendlyError = `OpenAI API 认证失败：${msg}\n\n请检查：\n1. API Endpoint 是否正确\n2. API Key 是否有效\n3. 是否有权限访问该模型`;
      } else if (
        msg.includes("quota") ||
        msg.includes("limit") ||
        msg.includes("429")
      ) {
        friendlyError = `OpenAI API 额度不足或请求过频：${msg}\n\n请检查：\n1. API 额度是否耗尽\n2. 是否超出速率限制\n3. 请稍后重试`;
      } else if (msg.includes("timeout") || msg.includes("超时")) {
        friendlyError = `OpenAI API 请求超时：${msg}\n\n请检查：\n1. 网络连接是否正常\n2. Endpoint 是否可访问\n3. 稍后重试`;
      } else if (msg.includes("Network") || msg.includes("网络")) {
        friendlyError = `网络连接失败：${msg}\n\n请检查：\n1. 网络连接是否正常\n2. 是否可以访问 OpenAI API\n3. 防火墙或代理设置`;
      } else if (msg.includes("no choices") || msg.includes("invalid")) {
        friendlyError = `OpenAI API 响应无效：${msg}\n\n请检查：\n1. 模型名称是否正确\n2. Endpoint URL 是否正确\n3. API 是否兼容 OpenAI 格式`;
      }

      throw new Error(friendlyError);
    }
  }

  /**
   * 翻译单个文本
   */
  private async translateSingle(
    text: string,
    systemPrompt: string,
  ): Promise<string> {
    const response = await apiClient.post(
      this.config.endpoint,
      {
        model: this.config.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text },
        ],
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      },
      {
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 60000,
        maxRetries: 3,
      },
    );

    ztoolkit.log(`[OpenAI] Response ok: ${response.ok}`);
    ztoolkit.log(`[OpenAI] Response status: ${response.status}`);
    ztoolkit.log(`[OpenAI] Response data exists: ${!!response.data}`);

    if (!response.ok) {
      throw new Error(response.error || "OpenAI API request failed");
    }

    if (!response.data) {
      throw new Error(
        `OpenAI API returned empty response. Status: ${response.status}, Error: ${response.error || "none"}`,
      );
    }

    const completion = response.data;
    ztoolkit.log(`[OpenAI] Completion data:`, completion);

    if (!completion.choices || completion.choices.length === 0) {
      throw new Error(
        `OpenAI API returned no choices. Response: ${JSON.stringify(completion)}`,
      );
    }

    const content = completion.choices[0].message?.content;
    if (!content) {
      throw new Error(
        `OpenAI API returned empty content. Choice: ${JSON.stringify(completion.choices[0])}`,
      );
    }

    return content.trim();
  }

  /**
   * 解释公式
   */
  async explainFormula(formula: string, targetLang: string): Promise<string> {
    try {
      ztoolkit.log(`[OpenAI] Explaining formula in ${targetLang}...`);

      const prompt = this.buildFormulaPrompt(formula, targetLang);

      const response = await apiClient.post(
        this.config.endpoint,
        {
          model: this.config.model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.5, // 稍高的温度以获得更自然的解释
          max_tokens: 500,
        },
        {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 60000,
          maxRetries: 2,
        },
      );

      if (!response.ok || !response.data) {
        throw new Error(response.error || "OpenAI API request failed");
      }

      const explanation = response.data.choices[0].message.content.trim();
      ztoolkit.log(`[OpenAI] Formula explanation successful`);

      return explanation;
    } catch (error) {
      ztoolkit.log("[OpenAI] Formula explanation error:", error);
      const msg = (error as Error).message;
      let friendlyError = `公式解释失败：${msg}`;

      if (msg.includes("认证失败") || msg.includes("Unauthorized")) {
        friendlyError = `公式解释失败：API 认证错误\n\n请检查 OpenAI API 配置。`;
      } else if (
        msg.includes("网络") ||
        msg.includes("Network") ||
        msg.includes("超时")
      ) {
        friendlyError = `公式解释失败：网络错误\n\n请检查网络连接并稍后重试。`;
      }

      throw new Error(friendlyError);
    }
  }

  /**
   * 测试连接
   */
  async testConnection(): Promise<boolean> {
    try {
      const result = await this.translate(["test"], "Chinese");
      return result.length > 0;
    } catch (error) {
      ztoolkit.log("[OpenAI] Connection test failed:", error);
      return false;
    }
  }

  /**
   * 估算费用
   * 基于 token 数量估算
   */
  estimateCost(characterCount: number): CostEstimate {
    // 估算 token 数量（英文约 0.75 tokens/char，中文约 1.5 tokens/char）
    // 这里使用保守估计：1 token/char
    const estimatedTokens = characterCount * 1.0;

    // 根据模型估算费用（需要根据实际模型调整）
    let costPer1MTokens = 0.5; // 默认使用 GPT-3.5 定价

    if (this.config.model.includes("gpt-4")) {
      costPer1MTokens = 30; // GPT-4 更贵
    } else if (this.config.model.includes("gpt-3.5")) {
      costPer1MTokens = 0.5;
    }

    const amount = (estimatedTokens / 1000000) * costPer1MTokens;

    return {
      amount: Math.max(0.01, amount),
      currency: "USD",
      unit: "estimated tokens",
      description: `Estimated at ~1 token/char, $${costPer1MTokens}/1M tokens for ${this.config.model}`,
    };
  }

  /**
   * 构建翻译系统提示词
   */
  private buildSystemPrompt(targetLang: string, sourceLang?: string): string {
    const source = sourceLang ? `from ${sourceLang} ` : "";

    return `You are a professional translator. Translate the following text ${source}to ${targetLang}.

Requirements:
- Maintain the original meaning and tone
- Preserve formatting (line breaks, emphasis, etc.)
- Keep technical terms accurate
- Only output the translation, no explanations or notes
- If the text is already in ${targetLang}, output it as-is`;
  }

  /**
   * 构建公式解释提示词
   */
  private buildFormulaPrompt(formula: string, targetLang: string): string {
    return `Explain the following LaTeX formula in ${targetLang} in simple, clear terms. Focus on what it means and represents, not how to write it.

Formula:
${formula}

Provide a concise explanation (2-3 sentences) that a non-expert can understand.`;
  }
}

/**
 * 创建 OpenAI 翻译服务
 */
export function createOpenAIService(
  config: OpenAIConfig,
): OpenAITranslationService {
  return new OpenAITranslationService(config);
}
