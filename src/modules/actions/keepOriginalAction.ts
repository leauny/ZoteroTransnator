/**
 * 保留原文 Action
 * 对于表格、图片等不需要翻译的内容，保持原样输出
 */

import { BaseAction } from "./base";
import type { ContentBlock, ProcessContext } from "../../types/content";
import type { ProcessResult } from "../../types/action";
import type { ContentType } from "../../types/content";

/**
 * 保留原文 Action
 */
export class KeepOriginalAction extends BaseAction {
  readonly name = "KeepOriginalAction";
  supportedTypes: ContentType[] = ["table", "image", "unknown"];

  /**
   * 处理单个内容块
   * 直接返回原文，并添加适当的注释
   */
  async process(
    block: ContentBlock,
    context: ProcessContext,
  ): Promise<ProcessResult> {
    // 根据内容类型添加不同的注释
    let annotation: string | undefined;

    switch (block.type) {
      case "table":
        // 检查用户是否希望翻译表格
        if (context.options.translateTables) {
          annotation = "【表格内容可通过配置启用翻译】";
        } else {
          annotation = "【表格内容保留原文】";
        }
        break;

      case "image":
        annotation = undefined; // 图片不需要注释
        break;

      case "unknown":
        annotation = "【未识别类型，保留原文】";
        break;

      default:
        annotation = undefined;
    }

    return {
      original: block.content,
      annotation,
      format: annotation ? "annotation" : "none",
      success: true,
    };
  }

  /**
   * 批量处理
   * 保留原文的处理很快，直接批量返回
   */
  async batchProcess(
    blocks: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]> {
    return blocks
      .map((block) => {
        if (this.supports(block)) {
          // 同步调用 process（虽然是 async，但实际是同步的）
          return this.process(block, context).then((r) => r);
        } else {
          return Promise.resolve({
            original: block.content,
            success: true,
            format: "none" as const,
          });
        }
      })
      .map((p) => {
        // 这里实际上是同步的，因为 process 没有异步操作
        let result: ProcessResult;
        p.then((r) => (result = r));
        return result!;
      });
  }

  /**
   * 保留原文无费用
   */
  estimateCost(block: ContentBlock): number {
    return 0;
  }
}
