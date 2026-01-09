/**
 * 翻译服务接口定义
 */

/**
 * 费用估算结果
 */
export interface CostEstimate {
  /** 费用金额 */
  amount: number;

  /** 货币单位 */
  currency: string;

  /** 计费单位说明 */
  unit: string;

  /** 详细说明 */
  description?: string;
}

/**
 * 翻译服务抽象接口
 *
 * 所有翻译服务（DeepL、OpenAI 等）都必须实现此接口
 */
export interface ITranslationService {
  /** 服务名称 */
  readonly name: string;

  /** 支持的语言列表 */
  readonly supportedLanguages: string[];

  /**
   * 翻译文本
   * @param texts 要翻译的文本数组
   * @param targetLang 目标语言代码
   * @param sourceLang 源语言代码（可选，自动检测）
   * @returns 翻译结果数组
   */
  translate(
    texts: string[],
    targetLang: string,
    sourceLang?: string,
  ): Promise<string[]>;

  /**
   * 解释公式（仅 LLM 类服务支持）
   * @param formula LaTeX 公式
   * @param targetLang 目标语言
   * @returns 公式解释文本
   */
  explainFormula?(formula: string, targetLang: string): Promise<string>;

  /**
   * 测试连接
   * @returns 是否连接成功
   */
  testConnection(): Promise<boolean>;

  /**
   * 估算翻译费用
   * @param characterCount 字符数
   * @returns 费用估算
   */
  estimateCost(characterCount: number): CostEstimate;
}

/**
 * DeepL 翻译服务配置
 */
export interface DeepLConfig {
  /** API Key */
  apiKey: string;

  /** API 端点（可选，默认使用官方端点） */
  endpoint?: string;

  /** 是否使用免费版 API */
  isFree?: boolean;
}

/**
 * OpenAI 兼容服务配置
 */
export interface OpenAIConfig {
  /** API 端点 */
  endpoint: string;

  /** API Key */
  apiKey: string;

  /** 模型名称 */
  model: string;

  /** 系统提示词（可选） */
  systemPrompt?: string;

  /** 温度参数（0-2，越高越随机） */
  temperature?: number;

  /** 最大 tokens */
  maxTokens?: number;
}

/**
 * 翻译服务类型
 */
export type TranslationServiceType = "deepl" | "openai";

/**
 * 翻译服务配置联合类型
 */
export type TranslationServiceConfig = DeepLConfig | OpenAIConfig;

/**
 * 翻译请求选项
 */
export interface TranslationOptions {
  /** 目标语言 */
  targetLang: string;

  /** 源语言（可选） */
  sourceLang?: string;

  /** 正式程度（仅 DeepL） */
  formality?: "default" | "more" | "less";

  /** 保留格式 */
  preserveFormatting?: boolean;

  /** 超时时间（毫秒） */
  timeout?: number;
}

/**
 * 翻译结果
 */
export interface TranslationResult {
  /** 翻译后的文本 */
  text: string;

  /** 检测到的源语言 */
  detectedSourceLang?: string;

  /** 使用的服务 */
  service: string;

  /** 耗时（毫秒） */
  duration: number;

  /** 费用信息 */
  cost?: {
    amount: number;
    currency: string;
  };
}

/**
 * DeepL API 响应
 */
export interface DeepLResponse {
  translations: Array<{
    detected_source_language: string;
    text: string;
  }>;
}

/**
 * OpenAI API 响应
 */
export interface OpenAIResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
