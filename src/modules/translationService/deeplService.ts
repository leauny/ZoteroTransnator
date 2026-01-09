/**
 * DeepL 翻译服务实现
 */

import { apiClient } from "../../utils/apiClient";
import type {
  ITranslationService,
  CostEstimate,
  DeepLConfig,
} from "../../types/translation";

/**
 * DeepL 翻译服务
 */
export class DeepLTranslationService implements ITranslationService {
  readonly name = "DeepL";

  readonly supportedLanguages = [
    "ZH",
    "EN",
    "EN-US",
    "EN-GB",
    "JA",
    "DE",
    "FR",
    "ES",
    "IT",
    "PT",
    "PT-BR",
    "PT-PT",
    "NL",
    "PL",
    "RU",
    "KO",
    "SV",
    "DA",
    "FI",
    "NO",
    "CS",
    "EL",
    "HU",
    "ID",
    "LT",
    "LV",
    "RO",
    "SK",
    "SL",
    "TR",
    "UK",
  ];

  private config: DeepLConfig;
  private endpoint: string;

  constructor(config: DeepLConfig) {
    this.config = config;

    // 根据是否为免费版选择端点
    if (config.endpoint) {
      this.endpoint = config.endpoint;
    } else if (config.isFree) {
      this.endpoint = "https://api-free.deepl.com/v2/translate";
    } else {
      this.endpoint = "https://api.deepl.com/v2/translate";
    }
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

    try {
      ztoolkit.log(
        `[DeepL] Translating ${texts.length} texts to ${targetLang}...`,
      );

      const requestBody: any = {
        text: texts,
        target_lang: targetLang.toUpperCase(),
      };

      if (sourceLang) {
        requestBody.source_lang = sourceLang.toUpperCase();
      }

      const response = await apiClient.post(this.endpoint, requestBody, {
        headers: {
          Authorization: `DeepL-Auth-Key ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 60000,
        maxRetries: 3,
      });

      if (!response.ok || !response.data) {
        throw new Error(response.error || "DeepL API request failed");
      }

      const translations = response.data.translations.map((t: any) => t.text);
      ztoolkit.log(`[DeepL] Translation successful`);

      return translations;
    } catch (error) {
      ztoolkit.log("[DeepL] Translation error:", error);
      const msg = (error as Error).message;
      let friendlyError = `DeepL 翻译失败：${msg}`;

      if (
        msg.includes("API request failed") ||
        msg.includes("403") ||
        msg.includes("Unauthorized")
      ) {
        friendlyError = `DeepL API 认证失败：${msg}\n\n请检查：\n1. API Key 是否正确\n2. API Key 是否有效\n3. 是否选择了正确的 API 类型（免费版/付费版）`;
      } else if (msg.includes("quota") || msg.includes("limit")) {
        friendlyError = `DeepL API 额度不足：${msg}\n\n请检查：\n1. API 额度是否耗尽\n2. 是否超出免费额度\n3. 请稍后重试`;
      } else if (msg.includes("timeout") || msg.includes("超时")) {
        friendlyError = `DeepL API 请求超时：${msg}\n\n请检查：\n1. 网络连接是否正常\n2. DeepL 服务是否可用\n3. 稍后重试`;
      } else if (msg.includes("Network") || msg.includes("网络")) {
        friendlyError = `网络连接失败：${msg}\n\n请检查：\n1. 网络连接是否正常\n2. 是否可以访问 DeepL API\n3. 防火墙或代理设置`;
      }

      throw new Error(friendlyError);
    }
  }

  /**
   * DeepL 不支持公式解释
   */
  explainFormula?(formula: string, targetLang: string): Promise<string> {
    throw new Error(
      "DeepL service does not support formula explanation. Please use an LLM-based service.",
    );
  }

  /**
   * 测试连接
   */
  async testConnection(): Promise<boolean> {
    try {
      const result = await this.translate(["test"], "ZH");
      return result.length > 0;
    } catch (error) {
      ztoolkit.log("[DeepL] Connection test failed:", error);
      return false;
    }
  }

  /**
   * 估算费用
   * DeepL 按字符收费
   */
  estimateCost(characterCount: number): CostEstimate {
    // DeepL 定价：
    // - 免费版：每月 500,000 字符免费
    // - Pro API：约 $20/百万字符
    const costPerMillionChars = this.config.isFree ? 0 : 20;
    const amount = (characterCount / 1000000) * costPerMillionChars;

    return {
      amount: Math.max(0.01, amount), // 最小 $0.01
      currency: "USD",
      unit: "per 1M characters",
      description: this.config.isFree
        ? "DeepL Free API (500K chars/month)"
        : `DeepL API ($${costPerMillionChars}/million chars)`,
    };
  }
}

/**
 * 创建 DeepL 翻译服务
 */
export function createDeepLService(
  config: DeepLConfig,
): DeepLTranslationService {
  return new DeepLTranslationService(config);
}
