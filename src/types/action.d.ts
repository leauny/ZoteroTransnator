/**
 * Action 接口定义
 * 使用策略模式处理不同类型的内容块
 */

import type { ContentBlock, ContentType, ProcessContext } from "./content";

/**
 * 处理结果格式
 */
export type ProcessResultFormat =
  | "quote" // 引用块格式 (> text)
  | "italic" // 斜体格式 (*text*)
  | "annotation" // 注释格式 (> 【注释】)
  | "none"; // 无特殊格式

/**
 * 内容处理结果
 */
export interface ProcessResult {
  /** 原始内容 */
  original: string;

  /** 处理后的内容（翻译、解释等） */
  processed?: string;

  /** 注释文本（如"表格内容保留原文"） */
  annotation?: string;

  /** 输出格式 */
  format: ProcessResultFormat;

  /** 是否成功处理 */
  success: boolean;

  /** 错误信息（如果失败） */
  error?: string;

  /** 处理耗时（毫秒） */
  duration?: number;

  /** 费用信息 */
  cost?: {
    amount: number;
    currency: string;
  };
}

/**
 * 内容处理 Action 接口
 *
 * 每个 Action 负责处理特定类型的内容块
 * 例如：TranslateAction 处理文本翻译，ExplainFormulaAction 处理公式解释
 */
export interface IContentAction {
  /** Action 名称 */
  readonly name: string;

  /** 支持的内容类型 */
  readonly supportedTypes: ContentType[];

  /**
   * 处理单个内容块
   * @param block 内容块
   * @param context 处理上下文
   * @returns 处理结果
   */
  process(block: ContentBlock, context: ProcessContext): Promise<ProcessResult>;

  /**
   * 批量处理多个内容块（可选优化）
   * 默认实现：逐个调用 process
   * @param blocks 内容块数组
   * @param context 处理上下文
   * @returns 处理结果数组
   */
  batchProcess?(
    blocks: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]>;

  /**
   * 估算处理单个块的费用
   * @param block 内容块
   * @returns 费用（单位：美元）
   */
  estimateCost?(block: ContentBlock): number;

  /**
   * 验证是否可以处理该内容块
   * @param block 内容块
   * @returns 是否支持
   */
  supports(block: ContentBlock): boolean;
}

/**
 * Action 工厂接口
 */
export interface IActionFactory {
  /**
   * 根据内容类型获取对应的 Action
   * @param type 内容类型
   * @param context 处理上下文
   * @returns Action 实例
   */
  getAction(type: ContentType, context: ProcessContext): IContentAction;

  /**
   * 注册新的 Action
   * @param action Action 实例
   */
  register(action: IContentAction): void;

  /**
   * 获取所有已注册的 Action
   * @returns Action 列表
   */
  getAllActions(): IContentAction[];
}

/**
 * Action 配置
 */
export interface ActionConfig {
  /** Action 类型 */
  type: "translate" | "explain-formula" | "keep-original" | "custom";

  /** 是否启用 */
  enabled: boolean;

  /** 优先级（数字越大优先级越高） */
  priority?: number;

  /** 自定义配置 */
  config?: Record<string, any>;
}
