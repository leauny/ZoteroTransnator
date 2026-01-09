/**
 * 翻译 Action
 * 负责翻译文本、标题、列表等内容
 */

import { BaseAction } from "./base";
import type { ContentBlock, ProcessContext } from "../../types/content";
import type { ProcessResult } from "../../types/action";
import type { ContentType } from "../../types/content";
import type { ITranslationService } from "../../types/translation";

/**
 * 翻译 Action
 */
export class TranslateAction extends BaseAction {
  readonly name = "TranslateAction";
  supportedTypes: ContentType[] = ["text", "title", "list"];

  /**
   * 处理单个内容块
   */
  async process(
    block: ContentBlock,
    context: ProcessContext,
  ): Promise<ProcessResult> {
    const startTime = Date.now();

    try {
      // 获取翻译服务
      const translationService = this.getTranslationService(context);

      // 调用翻译 API
      const translations = await translationService.translate(
        [block.content],
        context.targetLang,
        context.sourceLang,
      );

      const translated = translations[0];
      const duration = Date.now() - startTime;

      // 根据内容类型决定输出格式
      const format = block.type === "title" ? "italic" : "quote";

      return this.createSuccessResult(
        block.content,
        translated,
        format,
        duration,
      );
    } catch (error) {
      ztoolkit.log(
        `[TranslateAction] Error translating block ${block.id}:`,
        error,
      );
      return this.createErrorResult(
        block.content,
        `Translation failed: ${(error as Error).message}`,
      );
    }
  }

  /**
   * 批量处理优化
   * 将多个块一次性发送给翻译 API
   */
  async batchProcess(
    blocks: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]> {
    const startTime = Date.now();
    const supportedBlocks = blocks.filter((b) => this.supports(b));

    if (supportedBlocks.length === 0) {
      return blocks.map((b) => ({
        original: b.content,
        success: true,
        format: "none" as const,
      }));
    }

    try {
      // 获取翻译服务
      const translationService = this.getTranslationService(context);

      // 提取所有需要翻译的文本
      const texts = supportedBlocks.map((b) => b.content);

      // 批量翻译
      const translations = await translationService.translate(
        texts,
        context.targetLang,
        context.sourceLang,
      );

      const duration = Date.now() - startTime;
      const avgDuration = duration / supportedBlocks.length;

      // 构建结果
      const results: ProcessResult[] = [];
      let translationIndex = 0;

      for (const block of blocks) {
        if (this.supports(block)) {
          const translated = translations[translationIndex++];
          const format = block.type === "title" ? "italic" : "quote";

          results.push(
            this.createSuccessResult(
              block.content,
              translated,
              format,
              avgDuration,
            ),
          );
        } else {
          results.push({
            original: block.content,
            success: true,
            format: "none",
          });
        }

        // 更新进度
        if (context.onProgress) {
          context.onProgress({
            stage: "processing",
            percent: (results.length / blocks.length) * 100,
            processedBlocks: results.length,
            totalBlocks: blocks.length,
            currentBlock: block,
            message: `Translating ${results.length}/${blocks.length} blocks...`,
          });
        }
      }

      return results;
    } catch (error) {
      ztoolkit.log("[TranslateAction] Batch translation failed:", error);

      // 批量翻译失败，回退到逐个翻译
      ztoolkit.log(
        "[TranslateAction] Falling back to individual translation...",
      );
      return await super.batchProcess(blocks, context);
    }
  }

  /**
   * 估算翻译费用
   */
  estimateCost(block: ContentBlock): number {
    // 根据字符数估算（具体费用由翻译服务决定）
    const charCount = block.content.length;
    // 这里返回字符数，实际费用在外部计算
    return charCount;
  }

  /**
   * 获取翻译服务实例
   */
  private getTranslationService(context: ProcessContext): ITranslationService {
    // 从 context 中获取翻译服务实例
    const { translationService } = context;

    if (!translationService || !translationService.instance) {
      throw new Error("Translation service not available in context");
    }

    return translationService.instance;
  }
}
