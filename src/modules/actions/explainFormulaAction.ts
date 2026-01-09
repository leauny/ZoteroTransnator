/**
 * 公式解释 Action
 * 使用 LLM 解释 LaTeX 公式的含义
 */

import { BaseAction } from "./base";
import type { ContentBlock, ProcessContext } from "../../types/content";
import type { ProcessResult } from "../../types/action";
import type { ContentType } from "../../types/content";
import type { ITranslationService } from "../../types/translation";

/**
 * 公式解释 Action
 */
export class ExplainFormulaAction extends BaseAction {
  readonly name = "ExplainFormulaAction";
  supportedTypes: ContentType[] = ["formula"];

  /**
   * 处理单个公式块
   */
  async process(
    block: ContentBlock,
    context: ProcessContext,
  ): Promise<ProcessResult> {
    const startTime = Date.now();

    // 检查是否启用公式解释
    if (!context.options.explainFormulas) {
      return {
        original: block.content,
        success: true,
        format: "none",
      };
    }

    try {
      // 获取翻译服务（需要支持 LLM 的服务）
      const translationService = this.getTranslationService(context);

      // 检查服务是否支持公式解释
      if (!translationService.explainFormula) {
        ztoolkit.log(
          "[ExplainFormulaAction] Service does not support formula explanation",
        );
        return {
          original: block.content,
          annotation: "【公式解释需要 LLM 服务支持】",
          format: "annotation",
          success: true,
        };
      }

      // 调用 LLM 解释公式
      const explanation = await translationService.explainFormula(
        block.content,
        context.targetLang,
      );

      const duration = Date.now() - startTime;

      return {
        original: block.content,
        processed: explanation,
        annotation: "【公式解释】",
        format: "quote",
        success: true,
        duration,
      };
    } catch (error) {
      ztoolkit.log(
        `[ExplainFormulaAction] Error explaining formula ${block.id}:`,
        error,
      );

      // 公式解释失败，返回原公式（不影响整体流程）
      return {
        original: block.content,
        annotation: "【公式解释失败】",
        format: "annotation",
        success: true,
      };
    }
  }

  /**
   * 批量处理优化
   * 公式通常较少，逐个处理即可
   */
  async batchProcess(
    blocks: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]> {
    const results: ProcessResult[] = [];
    const formulaBlocks = blocks.filter((b) => this.supports(b));

    ztoolkit.log(
      `[ExplainFormulaAction] Processing ${formulaBlocks.length} formulas...`,
    );

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];

      if (this.supports(block)) {
        const result = await this.process(block, context);
        results.push(result);

        // 更新进度
        if (context.onProgress) {
          context.onProgress({
            stage: "processing",
            percent: ((i + 1) / blocks.length) * 100,
            processedBlocks: i + 1,
            totalBlocks: blocks.length,
            currentBlock: block,
            message: `Explaining formula ${results.filter((r) => r.processed).length}/${formulaBlocks.length}...`,
          });
        }
      } else {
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
   * 估算公式解释费用
   * LLM 调用通常比翻译贵
   */
  estimateCost(block: ContentBlock): number {
    // 假设每个公式解释需要约 200 tokens
    // 这里返回 tokens 估算值
    return 200;
  }

  /**
   * 获取翻译服务实例
   * 注意：必须是支持 LLM 的服务（如 OpenAI）
   */
  private getTranslationService(context: ProcessContext): ITranslationService {
    const { translationService } = context;

    if (!translationService || !translationService.instance) {
      throw new Error("Translation service not available in context");
    }

    // 检查是否为 LLM 服务
    if (translationService.type !== "openai") {
      ztoolkit.log(
        "[ExplainFormulaAction] Warning: Formula explanation requires LLM service",
      );
    }

    return translationService.instance;
  }
}
