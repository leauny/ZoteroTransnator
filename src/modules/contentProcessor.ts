/**
 * 内容处理器
 * 协调 OCR、Action、翻译服务的核心处理流程
 */

import type {
  ContentBlock,
  ProcessContext,
  ProcessProgress,
  ProcessingResult,
} from "../types/content";
import type { ProcessResult } from "../types/action";
import type { ITranslationService } from "../types/translation";
import { getActionFactory } from "./actions";
import { createOCRService } from "./ocrService";
import { createTranslationServiceFromPrefs } from "./translationService";
import { ConfigManager } from "../utils/configManager";
import { getPref } from "../utils/prefs";

/**
 * 处理选项
 */
export interface ContentProcessorOptions {
  /** PDF 文件路径 */
  pdfPath: string;

  /** 进度回调 */
  onProgress?: (progress: ProcessProgress) => void;

  /** 取消回调 */
  onCancel?: () => boolean;

  /** 是否取消 */
  shouldCancel?: () => boolean;
}

/**
 * 内容处理器类
 */
export class ContentProcessor {
  private translationService: ITranslationService | null = null;
  private actionFactory = getActionFactory();

  /**
   * 处理 PDF 文件
   */
  async process(options: ContentProcessorOptions): Promise<ProcessingResult> {
    const startTime = Date.now();
    const { pdfPath, onProgress, shouldCancel } = options;

    try {
      ztoolkit.log("[ContentProcessor] Starting process for:", pdfPath);

      // 1. 验证配置
      ztoolkit.log("[ContentProcessor] Validating configuration");
      onProgress?.({
        stage: "准备中",
        percent: 0,
        processedBlocks: 0,
        totalBlocks: 0,
        message: "正在验证配置...",
      });
      this.validateConfiguration();
      ztoolkit.log("[ContentProcessor] Configuration valid");

      // 2. 初始化服务
      ztoolkit.log("[ContentProcessor] Initializing services");
      onProgress?.({
        stage: "准备中",
        percent: 5,
        processedBlocks: 0,
        totalBlocks: 0,
        message: "正在初始化翻译服务...",
      });
      await this.initializeServices();
      ztoolkit.log("[ContentProcessor] Services initialized");

      // 3. OCR 识别
      ztoolkit.log("[ContentProcessor] Starting OCR");
      onProgress?.({
        stage: "正在识别 PDF 内容 (OCR)",
        percent: 10,
        processedBlocks: 0,
        totalBlocks: 0,
        message: "正在从 PDF 中提取文本和图像内容...",
      });

      const blocks = await this.performOCR(pdfPath, onProgress);
      ztoolkit.log("[ContentProcessor] OCR completed, blocks:", blocks.length);

      if (shouldCancel?.()) {
        throw new Error("Processing cancelled by user");
      }

      // 4. 处理内容块
      ztoolkit.log("[ContentProcessor] Starting block processing");
      onProgress?.({
        stage: "正在翻译内容",
        percent: 30,
        processedBlocks: 0,
        totalBlocks: blocks.length,
        message: `准备翻译 ${blocks.length} 个内容块...`,
      });

      const results = await this.processBlocks(blocks, onProgress);
      ztoolkit.log("[ContentProcessor] Block processing completed");

      if (shouldCancel?.()) {
        throw new Error("Processing cancelled by user");
      }

      // 5. 计算费用和统计
      ztoolkit.log("[ContentProcessor] Calculating costs and stats");
      const cost = this.calculateCost(blocks, results);
      const stats = this.calculateStats(blocks, results, startTime);

      onProgress?.({
        stage: "生成笔记",
        percent: 100,
        processedBlocks: blocks.length,
        totalBlocks: blocks.length,
        message: "处理完成，正在生成笔记...",
      });

      ztoolkit.log("[ContentProcessor] Process completed successfully");
      return {
        blocks,
        results,
        cost: {
          ...cost,
          characterCount: blocks.reduce(
            (sum, block) => sum + block.content.length,
            0,
          ),
        },
        statistics: {
          totalBlocks: stats.totalBlocks,
          successfulBlocks: stats.successfulBlocks,
          failedBlocks: stats.failedBlocks,
          duration: stats.duration,
        },
      };
    } catch (error) {
      ztoolkit.log("[ContentProcessor] Error occurred:", error);
      ztoolkit.log("[ContentProcessor] Error stack:", (error as Error).stack);
      throw error;
    }
  }

  /**
   * 验证配置
   */
  private validateConfiguration(): void {
    const validation = ConfigManager.validateConfig();

    if (!validation.valid) {
      const errorMessage = `Configuration incomplete:\n${validation.errors.join("\n")}`;
      throw new Error(errorMessage);
    }
  }

  /**
   * 初始化服务
   */
  private async initializeServices(): Promise<void> {
    // 创建翻译服务
    this.translationService = createTranslationServiceFromPrefs();

    ztoolkit.log("[ContentProcessor] Services initialized");
  }

  /**
   * 执行 OCR
   */
  private async performOCR(
    pdfPath: string,
    onProgress?: (progress: ProcessProgress) => void,
  ): Promise<ContentBlock[]> {
    const ocrConfig = ConfigManager.getOCRConfig();

    if (!ocrConfig) {
      throw new Error("OCR configuration not found");
    }

    const ocrService = createOCRService(ocrConfig);

    const blocks = await ocrService.processPDF(pdfPath);

    return blocks;
  }

  /**
   * 处理内容块
   */
  private async processBlocks(
    blocks: ContentBlock[],
    onProgress?: (progress: ProcessProgress) => void,
  ): Promise<ProcessResult[]> {
    if (!this.translationService) {
      throw new Error("Translation service not initialized");
    }

    // 构建处理上下文
    const context: ProcessContext = {
      targetLang: getPref("translation.targetLang") || "ZH",
      translationService: {
        type: (getPref("translation.service") as "deepl" | "openai") || "deepl",
        instance: this.translationService,
      },
      options: {
        translateTables: getPref("advanced.translateTables") || false,
        explainFormulas: getPref("advanced.explainFormulas") || true,
        batchSize: getPref("advanced.batchSize") || 10,
      },
      onProgress: (progress) => {
        onProgress?.({
          ...progress,
          percent: 30 + progress.percent * 0.6, // 30-90%
        });
      },
    };

    // 按类型分组处理
    const results: ProcessResult[] = [];
    const batchSize = context.options.batchSize;

    // 分批处理
    for (let i = 0; i < blocks.length; i += batchSize) {
      const batch = blocks.slice(i, i + batchSize);
      const batchResults = await this.processBatch(batch, context);
      results.push(...batchResults);

      // 更新进度
      const processed = i + batch.length;
      const progressPercent = 30 + (processed / blocks.length) * 60;
      onProgress?.({
        stage: "正在翻译内容",
        percent: progressPercent,
        processedBlocks: processed,
        totalBlocks: blocks.length,
        message: `已处理 ${processed}/${blocks.length} 个内容块 (${Math.round((processed / blocks.length) * 100)}%)`,
      });
    }

    return results;
  }

  /**
   * 处理一批内容块
   */
  private async processBatch(
    batch: ContentBlock[],
    context: ProcessContext,
  ): Promise<ProcessResult[]> {
    const results: ProcessResult[] = [];

    for (const block of batch) {
      try {
        // 获取对应的 Action
        const action = this.actionFactory.getAction(block.type, context);

        // 处理内容块
        const result = await action.process(block, context);
        results.push(result);
      } catch (error) {
        ztoolkit.log(
          `[ContentProcessor] Error processing block ${block.id}:`,
          error,
        );

        // 处理失败，返回原文
        results.push({
          original: block.content,
          success: false,
          error: (error as Error).message,
          format: "none",
        });
      }
    }

    return results;
  }

  /**
   * 计算费用
   */
  private calculateCost(
    blocks: ContentBlock[],
    results: ProcessResult[],
  ): ProcessingResult["cost"] {
    if (!this.translationService) {
      return { ocr: 0, translation: 0, total: 0, currency: "USD" };
    }

    // OCR 费用（通常包含在套餐中，这里假设为 0）
    const ocrCost = 0;

    // 翻译费用
    const totalChars = blocks
      .filter((b, i) => results[i].success && results[i].processed)
      .reduce((sum, b) => sum + b.content.length, 0);

    const translationCostEstimate =
      this.translationService.estimateCost(totalChars);
    const translationCost = translationCostEstimate.amount;

    return {
      ocr: ocrCost,
      translation: translationCost,
      total: ocrCost + translationCost,
      currency: translationCostEstimate.currency,
    };
  }

  /**
   * 计算统计信息
   */
  private calculateStats(
    blocks: ContentBlock[],
    results: ProcessResult[],
    startTime: number,
  ): ProcessingResult["statistics"] {
    const duration = Date.now() - startTime;

    const translatedBlocks = results.filter(
      (r, i) => r.success && r.processed && blocks[i].type !== "formula",
    ).length;

    const explainedFormulas = results.filter(
      (r, i) => r.success && r.processed && blocks[i].type === "formula",
    ).length;

    const failedBlocks = results.filter((r) => !r.success).length;

    return {
      totalBlocks: blocks.length,
      successfulBlocks: translatedBlocks + explainedFormulas,
      failedBlocks,
      duration,
    };
  }
}

/**
 * 创建内容处理器实例
 */
export function createContentProcessor(): ContentProcessor {
  return new ContentProcessor();
}
