/**
 * 配置管理模块
 * 扩展基础 prefs.ts，提供配置验证和默认值
 */

import { getPref, setPref, clearPref } from "./prefs";
import type { OCRConfig } from "../types/ocr";
import type {
  DeepLConfig,
  OpenAIConfig,
  TranslationServiceType,
} from "../types/translation";

/**
 * 默认配置值
 */
export const DEFAULT_CONFIG = {
  // OCR 配置
  ocr: {
    timeout: 120000, // 2 分钟
    maxRetries: 2,
  },

  // 翻译配置
  translation: {
    service: "deepl" as TranslationServiceType,
    targetLang: "ZH",
    deepl: {
      isFree: false,
    },
    openai: {
      model: "gpt-3.5-turbo",
      temperature: 0.2,
    },
  },

  // 高级选项
  advanced: {
    translateTables: false,
    explainFormulas: true,
    skipFormulas: false,
    batchSize: 10,
    timeout: 60000,
    maxConcurrent: 3,
  },

  // UI 选项
  ui: {
    showCostEstimate: true,
    confirmBeforeProcess: true,
  },
};

/**
 * 配置管理类
 */
export class ConfigManager {
  /**
   * 初始化配置（设置默认值）
   */
  static initializeDefaults(): void {
    // OCR 配置
    if (!getPref("ocr.timeout")) {
      setPref("ocr.timeout", DEFAULT_CONFIG.ocr.timeout);
    }
    if (!getPref("ocr.maxRetries")) {
      setPref("ocr.maxRetries", DEFAULT_CONFIG.ocr.maxRetries);
    }

    // 翻译配置
    if (!getPref("translation.service")) {
      setPref("translation.service", DEFAULT_CONFIG.translation.service);
    }
    if (!getPref("translation.targetLang")) {
      setPref("translation.targetLang", DEFAULT_CONFIG.translation.targetLang);
    }
    if (getPref("translation.deepl.isFree") === undefined) {
      setPref(
        "translation.deepl.isFree",
        DEFAULT_CONFIG.translation.deepl.isFree,
      );
    }
    if (!getPref("translation.openai.model")) {
      setPref(
        "translation.openai.model",
        DEFAULT_CONFIG.translation.openai.model,
      );
    }
    if (!getPref("translation.openai.temperature")) {
      setPref(
        "translation.openai.temperature",
        DEFAULT_CONFIG.translation.openai.temperature,
      );
    }

    // 高级选项
    if (getPref("advanced.translateTables") === undefined) {
      setPref(
        "advanced.translateTables",
        DEFAULT_CONFIG.advanced.translateTables,
      );
    }
    if (getPref("advanced.explainFormulas") === undefined) {
      setPref(
        "advanced.explainFormulas",
        DEFAULT_CONFIG.advanced.explainFormulas,
      );
    }
    if (getPref("advanced.skipFormulas") === undefined) {
      setPref("advanced.skipFormulas", DEFAULT_CONFIG.advanced.skipFormulas);
    }
    if (!getPref("advanced.batchSize")) {
      setPref("advanced.batchSize", DEFAULT_CONFIG.advanced.batchSize);
    }
    if (!getPref("advanced.timeout")) {
      setPref("advanced.timeout", DEFAULT_CONFIG.advanced.timeout);
    }
    if (!getPref("advanced.maxConcurrent")) {
      setPref("advanced.maxConcurrent", DEFAULT_CONFIG.advanced.maxConcurrent);
    }

    // UI 选项
    if (getPref("ui.showCostEstimate") === undefined) {
      setPref("ui.showCostEstimate", DEFAULT_CONFIG.ui.showCostEstimate);
    }
    if (getPref("ui.confirmBeforeProcess") === undefined) {
      setPref(
        "ui.confirmBeforeProcess",
        DEFAULT_CONFIG.ui.confirmBeforeProcess,
      );
    }

    ztoolkit.log("[ConfigManager] Default config initialized");
  }

  /**
   * 获取 OCR 配置
   */
  static getOCRConfig(): OCRConfig | null {
    const apiUrl = getPref("ocr.apiUrl");
    const token = getPref("ocr.token");

    if (!apiUrl || !token) {
      return null;
    }

    // UI 中配置的是秒，需要转换为毫秒
    const timeoutSeconds = Number(getPref("ocr.timeout")) || 0;
    const timeout = timeoutSeconds
      ? timeoutSeconds * 1000
      : DEFAULT_CONFIG.ocr.timeout;
    const maxRetries =
      Number(getPref("ocr.maxRetries")) || DEFAULT_CONFIG.ocr.maxRetries;

    ztoolkit.log("[ConfigManager] OCR Config:", {
      timeoutSeconds: timeoutSeconds,
      timeoutMs: timeout,
      maxRetries: maxRetries,
    });

    return {
      apiUrl,
      token,
      timeout,
      maxRetries,
    };
  }

  /**
   * 设置 OCR 配置
   */
  static setOCRConfig(config: Partial<OCRConfig>): void {
    if (config.apiUrl !== undefined) {
      setPref("ocr.apiUrl", config.apiUrl);
    }
    if (config.token !== undefined) {
      setPref("ocr.token", config.token);
    }
    if (config.timeout !== undefined) {
      setPref("ocr.timeout", config.timeout);
    }
    if (config.maxRetries !== undefined) {
      setPref("ocr.maxRetries", config.maxRetries);
    }
  }

  /**
   * 获取翻译服务类型
   */
  static getTranslationServiceType(): TranslationServiceType {
    return (
      (getPref("translation.service") as TranslationServiceType) ||
      DEFAULT_CONFIG.translation.service
    );
  }

  /**
   * 获取 DeepL 配置
   */
  static getDeepLConfig(): DeepLConfig | null {
    const apiKey = getPref("translation.deepl.apiKey");

    if (!apiKey) {
      return null;
    }

    return {
      apiKey,
      isFree:
        getPref("translation.deepl.isFree") ||
        DEFAULT_CONFIG.translation.deepl.isFree,
    };
  }

  /**
   * 设置 DeepL 配置
   */
  static setDeepLConfig(config: Partial<DeepLConfig>): void {
    if (config.apiKey !== undefined) {
      setPref("translation.deepl.apiKey", config.apiKey);
    }
    if (config.isFree !== undefined) {
      setPref("translation.deepl.isFree", config.isFree);
    }
  }

  /**
   * 获取 OpenAI 配置
   */
  static getOpenAIConfig(): OpenAIConfig | null {
    const endpoint = getPref("translation.openai.endpoint");
    const apiKey = getPref("translation.openai.apiKey");

    if (!endpoint || !apiKey) {
      return null;
    }

    const model: string =
      getPref("translation.openai.model") ||
      DEFAULT_CONFIG.translation.openai.model;

    const systemPrompt: string | undefined =
      getPref("translation.openai.systemPrompt") || undefined;

    let temperature: number = Number(getPref("translation.openai.temperature"));
    if (isNaN(temperature) || temperature < 0 || temperature > 2) {
      temperature = DEFAULT_CONFIG.translation.openai.temperature;
    }

    return {
      endpoint,
      apiKey,
      model,
      systemPrompt,
      temperature,
    };
  }

  /**
   * 设置 OpenAI 配置
   */
  static setOpenAIConfig(config: Partial<OpenAIConfig>): void {
    if (config.endpoint !== undefined) {
      setPref("translation.openai.endpoint", config.endpoint);
    }
    if (config.apiKey !== undefined) {
      setPref("translation.openai.apiKey", config.apiKey);
    }
    if (config.model !== undefined) {
      setPref("translation.openai.model", config.model);
    }
    if (config.systemPrompt !== undefined) {
      setPref("translation.openai.systemPrompt", config.systemPrompt);
    }
    if (config.temperature !== undefined) {
      setPref("translation.openai.temperature", config.temperature);
    }
  }

  /**
   * 验证配置是否完整
   */
  static validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 验证 OCR 配置
    const ocrConfig = this.getOCRConfig();
    if (!ocrConfig) {
      errors.push("OCR service not configured (missing API URL or token)");
    }

    // 验证翻译服务配置
    const serviceType = this.getTranslationServiceType();
    if (serviceType === "deepl") {
      const deeplConfig = this.getDeepLConfig();
      if (!deeplConfig) {
        errors.push("DeepL service not configured (missing API key)");
      }
    } else if (serviceType === "openai") {
      const openaiConfig = this.getOpenAIConfig();
      if (!openaiConfig) {
        errors.push(
          "OpenAI service not configured (missing endpoint or API key)",
        );
      }
    } else {
      errors.push(`Invalid translation service type: ${serviceType}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 清除所有配置
   */
  static clearAll(): void {
    // OCR 配置
    clearPref("ocr.apiUrl");
    clearPref("ocr.token");
    clearPref("ocr.timeout");
    clearPref("ocr.maxRetries");

    // 翻译配置
    clearPref("translation.service");
    clearPref("translation.targetLang");
    clearPref("translation.deepl.apiKey");
    clearPref("translation.deepl.isFree");
    clearPref("translation.openai.endpoint");
    clearPref("translation.openai.apiKey");
    clearPref("translation.openai.model");
    clearPref("translation.openai.systemPrompt");
    clearPref("translation.openai.temperature");

    // 高级选项
    clearPref("advanced.translateTables");
    clearPref("advanced.explainFormulas");
    clearPref("advanced.skipFormulas");
    clearPref("advanced.batchSize");
    clearPref("advanced.timeout");
    clearPref("advanced.maxConcurrent");

    // UI 选项
    clearPref("ui.showCostEstimate");
    clearPref("ui.confirmBeforeProcess");

    ztoolkit.log("[ConfigManager] All config cleared");

    // 重新初始化默认值
    this.initializeDefaults();
  }

  /**
   * 导出配置（用于备份）
   */
  static exportConfig(): Record<string, any> {
    return {
      ocr: {
        apiUrl: getPref("ocr.apiUrl"),
        token: getPref("ocr.token"),
        timeout: getPref("ocr.timeout"),
        maxRetries: getPref("ocr.maxRetries"),
      },
      translation: {
        service: getPref("translation.service"),
        targetLang: getPref("translation.targetLang"),
        deepl: {
          apiKey: getPref("translation.deepl.apiKey"),
          isFree: getPref("translation.deepl.isFree"),
        },
        openai: {
          endpoint: getPref("translation.openai.endpoint"),
          apiKey: getPref("translation.openai.apiKey"),
          model: getPref("translation.openai.model"),
          systemPrompt: getPref("translation.openai.systemPrompt"),
          temperature: getPref("translation.openai.temperature"),
        },
      },
      advanced: {
        translateTables: getPref("advanced.translateTables"),
        explainFormulas: getPref("advanced.explainFormulas"),
        skipFormulas: getPref("advanced.skipFormulas"),
        batchSize: getPref("advanced.batchSize"),
        timeout: getPref("advanced.timeout"),
        maxConcurrent: getPref("advanced.maxConcurrent"),
      },
      ui: {
        showCostEstimate: getPref("ui.showCostEstimate"),
        confirmBeforeProcess: getPref("ui.confirmBeforeProcess"),
      },
    };
  }

  /**
   * 导入配置（从备份恢复）
   */
  static importConfig(config: Record<string, any>): void {
    // OCR 配置
    if (config.ocr) {
      this.setOCRConfig(config.ocr);
    }

    // 翻译配置
    if (config.translation) {
      if (config.translation.service) {
        setPref("translation.service", config.translation.service);
      }
      if (config.translation.targetLang) {
        setPref("translation.targetLang", config.translation.targetLang);
      }
      if (config.translation.deepl) {
        this.setDeepLConfig(config.translation.deepl);
      }
      if (config.translation.openai) {
        this.setOpenAIConfig(config.translation.openai);
      }
    }

    // 高级选项
    if (config.advanced) {
      Object.entries(config.advanced).forEach(([key, value]) => {
        setPref(`advanced.${key}` as any, value as any);
      });
    }

    // UI 选项
    if (config.ui) {
      Object.entries(config.ui).forEach(([key, value]) => {
        setPref(`ui.${key}` as any, value as any);
      });
    }

    ztoolkit.log("[ConfigManager] Config imported");
  }
}
