/**
 * PDF 处理主流程
 * 连接用户操作和核心处理模块
 */

import type { ProcessingResult } from "../types/content";
import { createContentProcessor } from "./contentProcessor";
import { createNoteGenerator } from "./noteGenerator";
import { createOCRService } from "./ocrService";
import { ConfigManager } from "../utils/configManager";
import { getPref } from "../utils/prefs";

/**
 * PDF 处理器类
 */
export class PDFProcessor {
  /**
   * 处理单个 PDF 项目
   */
  async processPDFItem(
    item: Zotero.Item,
    options?: {
      onProgress?: (progress: {
        stage: string;
        percent: number;
        message?: string;
      }) => void;
      onCancel?: () => boolean;
    },
  ): Promise<{ success: boolean; noteItem?: Zotero.Item; error?: Error }> {
    try {
      // 验证是否是 PDF 附件
      if (!this.isPDFAttachment(item)) {
        throw new Error("Selected item is not a PDF attachment");
      }

      // 获取 PDF 文件路径
      const pdfPath = await item.getFilePathAsync();
      if (!pdfPath) {
        throw new Error("Cannot get PDF file path");
      }

      // 获取父项目
      const parentItem = item.parentItem;
      if (!parentItem) {
        throw new Error("PDF has no parent item");
      }

      ztoolkit.log(`[PDFProcessor] Processing PDF: ${pdfPath}`);

      // 创建处理器
      const processor = createContentProcessor();

      // 处理 PDF
      const result = await processor.process({
        pdfPath,
        onProgress: options?.onProgress,
        onCancel: options?.onCancel,
      });

      ztoolkit.log(`[PDFProcessor] Processing complete:`, result.statistics);

      // 生成笔记
      const noteGenerator = createNoteGenerator();
      const markdown = noteGenerator.generateMarkdown(
        result.blocks,
        result.results,
      );
      const noteTitle = noteGenerator.generateNoteTitle(parentItem);

      // 创建 Zotero 笔记
      const noteItem = await noteGenerator.createZoteroNote(
        parentItem,
        markdown,
        noteTitle,
      );

      // 打开笔记
      noteGenerator.openNoteInSidebar(noteItem);

      ztoolkit.log(`[PDFProcessor] Note created successfully`);

      return { success: true, noteItem };
    } catch (error) {
      ztoolkit.log("[PDFProcessor] Error in processPDFItem");
      ztoolkit.log("[PDFProcessor] Error message:", (error as Error).message);
      ztoolkit.log("[PDFProcessor] Error stack:", (error as Error).stack);
      return { success: false, error: error as Error };
    }
  }

  /**
   * 批量处理多个 PDF 项目
   */
  async processPDFItems(
    items: Zotero.Item[],
    options?: {
      onProgress?: (progress: {
        total: number;
        current: number;
        currentItem: string;
        stage: string;
        percent: number;
      }) => void;
      onCancel?: () => boolean;
    },
  ): Promise<{
    successful: number;
    failed: number;
    results: Array<{ item: Zotero.Item; success: boolean; error?: Error }>;
  }> {
    const results: Array<{
      item: Zotero.Item;
      success: boolean;
      error?: Error;
    }> = [];
    let successful = 0;
    let failed = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      // 检查取消
      if (options?.onCancel?.()) {
        ztoolkit.log("[PDFProcessor] Batch processing cancelled");
        break;
      }

      const itemTitle = (item.getField("title") as string) || "Untitled";

      ztoolkit.log(
        `[PDFProcessor] Processing ${i + 1}/${items.length}: ${itemTitle}`,
      );

      // 处理单个项目
      const result = await this.processPDFItem(item, {
        onProgress: (progress) => {
          options?.onProgress?.({
            total: items.length,
            current: i + 1,
            currentItem: itemTitle,
            stage: progress.stage,
            percent: progress.percent,
          });
        },
        onCancel: options?.onCancel,
      });

      if (result.success) {
        successful++;
      } else {
        failed++;
      }

      results.push({
        item,
        success: result.success,
        error: result.error,
      });
    }

    return { successful, failed, results };
  }

  /**
   * 预估处理费用
   */
  async estimateCost(item: Zotero.Item): Promise<{
    success: boolean;
    estimate?: {
      totalCost: number;
      ocrCost: number;
      translationCost: number;
      currency: string;
      characterCount: number;
      blockCount: number;
    };
    error?: Error;
  }> {
    try {
      // 验证是否是 PDF 附件
      if (!this.isPDFAttachment(item)) {
        throw new Error("Selected item is not a PDF attachment");
      }

      // 获取 PDF 文件路径
      const pdfPath = await item.getFilePathAsync();
      if (!pdfPath) {
        throw new Error("Cannot get PDF file path");
      }

      ztoolkit.log(`[PDFProcessor] Estimating cost for: ${pdfPath}`);

      // 创建 OCR 服务并获取内容
      const ocrConfig = ConfigManager.getOCRConfig();
      if (!ocrConfig) {
        throw new Error("OCR configuration not found");
      }

      const ocrService = createOCRService(ocrConfig);
      const blocks = await ocrService.processPDF(pdfPath);

      // 简单的费用估算
      const characterCount = blocks.reduce(
        (sum: number, block: any) => sum + block.content.length,
        0,
      );
      const ocrCost = 0; // OCR 费用根据服务商定价
      const translationCost = (characterCount / 1000000) * 20; // DeepL 约 $20/1M 字符
      const totalCost = ocrCost + translationCost;

      ztoolkit.log(`[PDFProcessor] Cost estimate:`, {
        totalCost,
        ocrCost,
        translationCost,
      });

      return {
        success: true,
        estimate: {
          totalCost,
          ocrCost,
          translationCost,
          currency: "USD",
          characterCount,
          blockCount: blocks.length,
        },
      };
    } catch (error) {
      ztoolkit.log("[PDFProcessor] Error estimating cost");
      ztoolkit.log("[PDFProcessor] Error message:", (error as Error).message);
      ztoolkit.log("[PDFProcessor] Error stack:", (error as Error).stack);
      return { success: false, error: error as Error };
    }
  }

  /**
   * 验证配置
   */
  validateConfiguration(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 检查 OCR 配置
    const ocrApiUrl = getPref("ocr.apiUrl") as string;
    const ocrToken = getPref("ocr.token") as string;

    if (!ocrApiUrl || !ocrApiUrl.trim()) {
      errors.push("OCR API URL is not configured");
    }
    if (!ocrToken || !ocrToken.trim()) {
      errors.push("OCR API Token is not configured");
    }

    // 检查翻译服务配置
    const translationService = getPref("translation.service") as string;

    if (translationService === "deepl") {
      const apiKey = getPref("translation.deepl.apiKey") as string;
      if (!apiKey || !apiKey.trim()) {
        errors.push("DeepL API Key is not configured");
      }
    } else if (translationService === "openai") {
      const endpoint = getPref("translation.openai.endpoint") as string;
      const apiKey = getPref("translation.openai.apiKey") as string;
      if (!endpoint || !endpoint.trim()) {
        errors.push("OpenAI Endpoint is not configured");
      }
      if (!apiKey || !apiKey.trim()) {
        errors.push("OpenAI API Key is not configured");
      }
    } else {
      errors.push("Translation service is not configured");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 检查是否是 PDF 附件
   */
  private isPDFAttachment(item: Zotero.Item): boolean {
    return (
      item.isAttachment() && item.attachmentContentType === "application/pdf"
    );
  }
}

/**
 * 创建 PDF 处理器实例
 */
export function createPDFProcessor(): PDFProcessor {
  return new PDFProcessor();
}
