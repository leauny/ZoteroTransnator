/**
 * Action 基类和工厂实现
 */

import type {
  IContentAction,
  IActionFactory,
  ProcessResult,
} from "../../types/action";
import type {
  ContentBlock,
  ContentType,
  ProcessContext,
} from "../../types/content";

/**
 * Action 抽象基类
 * 提供默认实现，子类只需实现 process 方法
 */
export abstract class BaseAction implements IContentAction {
  abstract readonly name: string;
  abstract readonly supportedTypes: ContentType[];

  /**
   * 处理单个内容块（由子类实现）
   */
  abstract process(
    block: ContentBlock,
    context: ProcessContext,
  ): Promise<ProcessResult>;

  /**
   * 批量处理（默认实现：逐个处理）
   * 子类可以重写以优化批量处理
   */
  async batchProcess(
    blocks: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]> {
    const results: ProcessResult[] = [];

    for (const block of blocks) {
      if (this.supports(block)) {
        try {
          const result = await this.process(block, context);
          results.push(result);

          // 更新进度
          if (context.onProgress) {
            context.onProgress({
              stage: "processing",
              percent: (results.length / blocks.length) * 100,
              processedBlocks: results.length,
              totalBlocks: blocks.length,
              currentBlock: block,
            });
          }
        } catch (error) {
          // 单个块失败不影响其他块
          results.push({
            original: block.content,
            success: false,
            error: (error as Error).message || "Unknown error",
            format: "none",
          });
        }
      } else {
        // 不支持的类型，返回原文
        results.push({
          original: block.content,
          success: true,
          format: "none",
        });
      }
    }

    return results;
  }

  /**
   * 验证是否支持该内容块
   */
  supports(block: ContentBlock): boolean {
    return this.supportedTypes.includes(block.type);
  }

  /**
   * 估算费用（默认返回 0，子类可重写）
   */
  estimateCost(block: ContentBlock): number {
    return 0;
  }

  /**
   * 创建成功的处理结果
   */
  protected createSuccessResult(
    original: string,
    processed: string,
    format: ProcessResult["format"] = "quote",
    duration?: number,
  ): ProcessResult {
    return {
      original,
      processed,
      format,
      success: true,
      duration,
    };
  }

  /**
   * 创建失败的处理结果
   */
  protected createErrorResult(original: string, error: string): ProcessResult {
    return {
      original,
      success: false,
      error,
      format: "none",
    };
  }
}

/**
 * Action 工厂
 * 单例模式，管理所有 Action 实例
 */
export class ActionFactory implements IActionFactory {
  private static instance: ActionFactory;
  private actions: Map<string, IContentAction> = new Map();
  private typeToActionMap: Map<ContentType, IContentAction> = new Map();

  private constructor() {
    // 私有构造函数，防止外部实例化
  }

  /**
   * 获取工厂单例
   */
  static getInstance(): ActionFactory {
    if (!ActionFactory.instance) {
      ActionFactory.instance = new ActionFactory();
    }
    return ActionFactory.instance;
  }

  /**
   * 注册 Action
   */
  register(action: IContentAction): void {
    // 注册到 actions map
    this.actions.set(action.name, action);

    // 为每个支持的类型建立映射
    for (const type of action.supportedTypes) {
      this.typeToActionMap.set(type, action);
    }

    ztoolkit.log(`[ActionFactory] Registered action: ${action.name}`);
  }

  /**
   * 根据内容类型获取对应的 Action
   */
  getAction(type: ContentType, context: ProcessContext): IContentAction {
    const action = this.typeToActionMap.get(type);

    if (!action) {
      throw new Error(`No action registered for content type: ${type}`);
    }

    return action;
  }

  /**
   * 根据名称获取 Action
   */
  getActionByName(name: string): IContentAction | undefined {
    return this.actions.get(name);
  }

  /**
   * 获取所有已注册的 Action
   */
  getAllActions(): IContentAction[] {
    return Array.from(this.actions.values());
  }

  /**
   * 清空所有注册的 Action
   */
  clear(): void {
    this.actions.clear();
    this.typeToActionMap.clear();
  }

  /**
   * 检查某个类型是否有对应的 Action
   */
  hasActionForType(type: ContentType): boolean {
    return this.typeToActionMap.has(type);
  }
}

/**
 * 获取 Action 工厂实例的便捷函数
 */
export function getActionFactory(): ActionFactory {
  return ActionFactory.getInstance();
}
