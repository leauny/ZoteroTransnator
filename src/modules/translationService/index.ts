/**
 * 翻译服务工厂
 */

import type {
  ITranslationService,
  TranslationServiceType,
  DeepLConfig,
  OpenAIConfig,
} from "../../types/translation";
import { DeepLTranslationService } from "./deeplService";
import { OpenAITranslationService } from "./openaiService";
import { ConfigManager } from "../../utils/configManager";

/**
 * 翻译服务工厂
 */
export class TranslationServiceFactory {
  /**
   * 创建翻译服务实例
   */
  static create(
    type: TranslationServiceType,
    config: DeepLConfig | OpenAIConfig,
  ): ITranslationService {
    switch (type) {
      case "deepl":
        return new DeepLTranslationService(config as DeepLConfig);

      case "openai":
        return new OpenAITranslationService(config as OpenAIConfig);

      default:
        throw new Error(`Unsupported translation service type: ${type}`);
    }
  }

  /**
   * 根据配置创建服务
   * 从 Zotero Prefs 中读取配置
   */
  static createFromPrefs(): ITranslationService {
    // 使用 ConfigManager 获取服务类型（带默认值）
    const serviceType = ConfigManager.getTranslationServiceType();

    if (!serviceType) {
      throw new Error("Translation service not configured");
    }

    // 根据类型读取对应的配置
    if (serviceType === "deepl") {
      const config = ConfigManager.getDeepLConfig();

      if (!config) {
        throw new Error("DeepL API key not configured");
      }

      return this.create("deepl", config);
    } else if (serviceType === "openai") {
      const config = ConfigManager.getOpenAIConfig();

      if (!config) {
        throw new Error(
          "OpenAI service not configured (missing endpoint or API key)",
        );
      }

      return this.create("openai", config);
    }

    throw new Error(`Unknown service type: ${serviceType}`);
  }
}

/**
 * 便捷函数：创建翻译服务
 */
export function createTranslationService(
  type: TranslationServiceType,
  config: DeepLConfig | OpenAIConfig,
): ITranslationService {
  return TranslationServiceFactory.create(type, config);
}

/**
 * 便捷函数：从配置创建翻译服务
 */
export function createTranslationServiceFromPrefs(): ITranslationService {
  return TranslationServiceFactory.createFromPrefs();
}
