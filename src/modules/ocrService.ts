/**
 * OCR 服务
 * 封装百度 PaddleOCR-VL API
 */

import { apiClient } from "../utils/apiClient";
import { fromUint8Array } from "js-base64";
import type {
  OCRConfig,
  OCRRequest,
  OCRResponse,
  OCRProcessOptions,
  OCRError,
} from "../types/ocr";
import type { ContentBlock, ContentType } from "../types/content";

/**
 * OCR 服务类
 */
export class OCRService {
  private config: OCRConfig;

  constructor(config: OCRConfig) {
    this.config = config;
  }

  /**
   * 处理 PDF 文件，返回内容块数组
   */
  async processPDF(
    pdfPath: string,
    options: OCRProcessOptions = {},
  ): Promise<ContentBlock[]> {
    ztoolkit.log(`[OCRService] Processing PDF: ${pdfPath}`);

    try {
      // 1. 读取 PDF 文件
      const fileData = await this.readPDFFile(pdfPath);

      // 2. 转换为 Base64
      ztoolkit.log(
        `[OCRService] File data length before encoding: ${fileData.byteLength} bytes`,
      );
      const base64Data = fromUint8Array(fileData);

      ztoolkit.log(
        `[OCRService] PDF file read and encoded to Base64, size: ${base64Data.length} characters`,
      );
      if (base64Data.length === 0) {
        throw new Error(
          "Failed to encode PDF file to Base64 - result is empty",
        );
      }

      // 3. 调用 OCR API
      const ocrResponse = await this.callOCRAPI(base64Data, 0, options); // 0 = PDF

      // 4. 解析响应为内容块
      const blocks = this.parseOCRResponse(ocrResponse);

      ztoolkit.log(`[OCRService] Extracted ${blocks.length} content blocks`);
      return blocks;
    } catch (error) {
      ztoolkit.log("[OCRService] Error processing PDF");
      ztoolkit.log("[OCRService] Error message:", (error as Error).message);
      ztoolkit.log("[OCRService] Error stack:", (error as Error).stack);
      throw this.wrapError(error);
    }
  }

  /**
   * 处理图片文件，返回内容块数组
   */
  async processImage(
    imagePath: string,
    options: OCRProcessOptions = {},
  ): Promise<ContentBlock[]> {
    ztoolkit.log(`[OCRService] Processing image: ${imagePath}`);

    try {
      // 1. 读取图片文件
      const fileData = await this.readImageFile(imagePath);

      // 2. 转换为 Base64
      ztoolkit.log(
        `[OCRService] File data length before encoding: ${fileData.byteLength} bytes`,
      );
      const base64Data = fromUint8Array(fileData);

      ztoolkit.log(
        `[OCRService] Image file read and encoded to Base64, size: ${base64Data.length} characters`,
      );
      if (base64Data.length === 0) {
        throw new Error(
          "Failed to encode image file to Base64 - result is empty",
        );
      }

      // 3. 调用 OCR API
      const ocrResponse = await this.callOCRAPI(base64Data, 1, options); // 1 = Image

      // 4. 解析响应为内容块
      const blocks = this.parseOCRResponse(ocrResponse);

      ztoolkit.log(`[OCRService] Extracted ${blocks.length} content blocks`);
      return blocks;
    } catch (error) {
      ztoolkit.log("[OCRService] Error processing image");
      ztoolkit.log("[OCRService] Error message:", (error as Error).message);
      ztoolkit.log("[OCRService] Error stack:", (error as Error).stack);
      throw this.wrapError(error);
    }
  }

  /**
   * 读取 PDF 文件
   */
  private async readPDFFile(pdfPath: string): Promise<Uint8Array> {
    try {
      // 使用 Zotero 的文件 API 读取文件
      const file = Zotero.File.pathToFile(pdfPath);

      if (!file.exists()) {
        throw new Error(`File not found: ${pdfPath}`);
      }

      ztoolkit.log(`[OCRService] Reading file from path: ${pdfPath}`);
      const data: string = await Zotero.File.getBinaryContentsAsync(pdfPath);
      ztoolkit.log(`[OCRService] File size: ${data?.length || 0} bytes`);
      ztoolkit.log(
        `[OCRService] Data type: ${typeof data}, is Array: ${Array.isArray(data)}`,
      );

      // Zotero 返回的是 Latin-1 字符串形式的二进制数据
      // 将字符串转换回二进制数组
      const binary = data;
      const uint8Array = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        uint8Array[i] = binary.charCodeAt(i) & 0xff;
      }

      ztoolkit.log(
        `[OCRService] Converted to Uint8Array, byteLength: ${uint8Array.byteLength}`,
      );
      return uint8Array;
    } catch (error) {
      throw new Error(`Failed to read PDF file: ${(error as Error).message}`);
    }
  }

  /**
   * 读取图片文件
   */
  private async readImageFile(imagePath: string): Promise<Uint8Array> {
    try {
      const file = Zotero.File.pathToFile(imagePath);

      if (!file.exists()) {
        throw new Error(`File not found: ${imagePath}`);
      }

      ztoolkit.log(`[OCRService] Reading file from path: ${imagePath}`);
      const data: string = await Zotero.File.getBinaryContentsAsync(imagePath);
      ztoolkit.log(`[OCRService] File size: ${data?.length || 0} bytes`);
      ztoolkit.log(
        `[OCRService] Data type: ${typeof data}, is Array: ${Array.isArray(data)}`,
      );

      // Zotero 返回的是 Latin-1 字符串形式的二进制数据

      // 将字符串转换回二进制数组
      const binary = data;
      const uint8Array = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        uint8Array[i] = binary.charCodeAt(i) & 0xff;
      }

      ztoolkit.log(
        `[OCRService] Converted to Uint8Array, byteLength: ${uint8Array.byteLength}`,
      );
      return uint8Array;
    } catch (error) {
      throw new Error(`Failed to read image file: ${(error as Error).message}`);
    }
  }

  /**
   * 调用 OCR API
   */
  private async callOCRAPI(
    base64Data: string,
    fileType: 0 | 1,
    options: OCRProcessOptions,
  ): Promise<OCRResponse> {
    const { apiUrl, token } = this.config;

    // 构建请求体 - 按照 API 文档规范
    const requestBody: OCRRequest = {
      file: base64Data,
      fileType,
      // 必要的选项
      markdownIgnoreLabels: [
        "header",
        "header_image",
        "footer",
        "footer_image",
        "number",
        "footnote",
        "aside_text",
      ],
      useDocOrientationClassify: false,
      useDocUnwarping: false,
      useLayoutDetection: true,
      useChartRecognition: false,
      promptLabel: "ocr",
      repetitionPenalty: 1,
      temperature: 0,
      topP: 1,
      minPixels: 147384,
      maxPixels: 2822400,
      layoutNms: true,
    };

    ztoolkit.log("[OCRService] Calling OCR API...");
    ztoolkit.log("[OCRService] API URL:", apiUrl);
    ztoolkit.log("[OCRService] Config timeout:", this.config.timeout);
    ztoolkit.log(
      "[OCRService] Request payload keys:",
      Object.keys(requestBody).join(", "),
    );
    ztoolkit.log(
      "[OCRService] Request payload values:",
      Object.entries(requestBody)
        .map(([key, value]) => {
          if (key === "file") {
            return `${key}: [BASE64_DATA, length=${(value as string).length}]`;
          }
          return `${key}: ${JSON.stringify(value)}`;
        })
        .join("; "),
    );

    // 发送请求
    const timeout = this.config.timeout || 120000; // 默认 2 分钟
    ztoolkit.log("[OCRService] Using timeout:", timeout);

    const response = await apiClient.post<OCRResponse>(apiUrl, requestBody, {
      headers: {
        Authorization: `token ${token}`,
        "Content-Type": "application/json",
      },
      timeout: timeout,
      maxRetries: this.config.maxRetries || 2,
    });

    if (!response.ok || !response.data) {
      throw new Error(response.error || "OCR API request failed");
    }

    const ocrResponse = response.data;

    // 检查 API 响应状态
    if (ocrResponse.errorCode !== 0) {
      throw new Error(
        `OCR API error: ${ocrResponse.errorMsg} (code: ${ocrResponse.errorCode})`,
      );
    }

    ztoolkit.log("[OCRService] OCR API call successful");
    ztoolkit.log(
      "[OCRService] Response structure keys:",
      Object.keys(ocrResponse).join(", "),
    );
    ztoolkit.log(
      "[OCRService] Result keys:",
      Object.keys(ocrResponse.result || {}).join(", "),
    );
    if (ocrResponse.result) {
      ztoolkit.log(
        "[OCRService] Result.layoutParsingResults:",
        Array.isArray(ocrResponse.result.layoutParsingResults)
          ? `Array(${ocrResponse.result.layoutParsingResults.length})`
          : typeof ocrResponse.result.layoutParsingResults,
      );
      if (
        Array.isArray(ocrResponse.result.layoutParsingResults) &&
        ocrResponse.result.layoutParsingResults.length > 0
      ) {
        const firstPage = ocrResponse.result.layoutParsingResults[0];
        ztoolkit.log(
          "[OCRService] First page keys:",
          Object.keys(firstPage).join(", "),
        );
        ztoolkit.log(
          "[OCRService] First page.prunedResult keys:",
          firstPage.prunedResult
            ? Object.keys(firstPage.prunedResult).join(", ")
            : "undefined",
        );
      }
    }
    return ocrResponse;
  }

  /**
   * 解析 OCR 响应为内容块数组
   */
  private parseOCRResponse(response: OCRResponse): ContentBlock[] {
    const blocks: ContentBlock[] = [];
    let blockIdCounter = 0;

    ztoolkit.log("[OCRService] Starting parseOCRResponse...");
    const { layoutParsingResults } = response.result;
    ztoolkit.log(
      "[OCRService] layoutParsingResults:",
      Array.isArray(layoutParsingResults)
        ? `Array(${layoutParsingResults.length})`
        : typeof layoutParsingResults,
    );

    // 遍历每一页的结果
    for (const [pageIdx, pageResult] of layoutParsingResults.entries()) {
      ztoolkit.log(
        "[OCRService] Processing page, pageResult keys:",
        Object.keys(pageResult).join(", "),
      );
      const pruned = pageResult.prunedResult || ({} as any);
      const pageIndex = pruned.page_index ?? pageIdx;
      const pageBlocks = pruned.page_blocks;
      const parsingResList = pruned.parsing_res_list;

      ztoolkit.log(
        `[OCRService] Page ${pageIndex}: page_blocks=${Array.isArray(pageBlocks) ? `Array(${pageBlocks.length})` : typeof pageBlocks}, parsing_res_list=${Array.isArray(parsingResList) ? `Array(${parsingResList.length})` : typeof parsingResList}`,
      );

      let blocksSource: any[] = [];
      if (Array.isArray(pageBlocks) && pageBlocks.length > 0) {
        blocksSource = pageBlocks;
      } else if (Array.isArray(parsingResList) && parsingResList.length > 0) {
        ztoolkit.log(
          `[OCRService] Page ${pageIndex}: using parsing_res_list, first item keys: ${Object.keys(parsingResList[0]).join(", ")}`,
        );
        // PaddleOCR API 返回的字段: block_label, block_content, block_bbox, block_id, block_order, group_id
        blocksSource = parsingResList.map((item: any) => ({
          // 优先使用 PaddleOCR API 的标准字段
          type:
            item.block_label || item.type || item.label || item.cls || "text",
          text:
            item.block_content ||
            item.text ||
            item.paragraph ||
            item.content ||
            "",
          bbox:
            item.block_bbox ||
            item.bbox ||
            item.box ||
            item.rect ||
            item.region ||
            [],
          children: item.children || [],
          // 保留原始字段以便后续提取元数据
          ...item,
        }));
      } else {
        ztoolkit.log(
          `[OCRService] Page ${pageIndex}: no blocks found, skipping.`,
        );
        continue;
      }

      // 遍历页面中的每个块
      for (const block of blocksSource) {
        const contentBlock: ContentBlock = {
          id: `block_${blockIdCounter++}`,
          type: this.mapOCRTypeToContentType(block.type),
          content: block.text || "",
          pageIndex,
          bbox: block.bbox,
          metadata: this.extractMetadata(block),
        };

        blocks.push(contentBlock);

        // 如果有子块，递归处理
        if (block.children && block.children.length > 0) {
          const childBlocks = this.parseChildBlocks(
            block.children,
            pageIndex,
            blockIdCounter,
          );
          blocks.push(...childBlocks);
          blockIdCounter += childBlocks.length;
        }
      }
    }

    ztoolkit.log(
      `[OCRService] parseOCRResponse completed, total blocks: ${blocks.length}`,
    );
    return blocks;
  }

  /**
   * 解析子块
   */
  private parseChildBlocks(
    children: any[],
    pageIndex: number,
    startId: number,
  ): ContentBlock[] {
    const blocks: ContentBlock[] = [];
    let idCounter = startId;

    for (const child of children) {
      if (child.text) {
        blocks.push({
          id: `block_${idCounter++}`,
          type: this.mapOCRTypeToContentType(child.type),
          content: child.text,
          pageIndex,
          bbox: child.bbox,
          metadata: this.extractMetadata(child),
        });
      }

      // 递归处理子块的子块
      if (child.children && child.children.length > 0) {
        const nestedBlocks = this.parseChildBlocks(
          child.children,
          pageIndex,
          idCounter,
        );
        blocks.push(...nestedBlocks);
        idCounter += nestedBlocks.length;
      }
    }

    return blocks;
  }

  /**
   * 将 OCR 类型映射到内容类型
   * 参考: https://www.paddleocr.ai/latest/version3.x/pipeline_usage/PaddleOCR-VL.html
   */
  private mapOCRTypeToContentType(ocrType: string): ContentType {
    if (!ocrType) {
      ztoolkit.log("[OCRService] Warning: empty ocrType, defaulting to text");
      return "text";
    }

    const typeMap: Record<string, ContentType> = {
      // 文本类型
      text: "text",
      paragraph: "text",
      body_text: "text",
      plain_text: "text",
      abandoned: "text", // PaddleOCR 可能返回的类型
      reference: "text",
      footnote: "text",

      // 标题类型
      title: "title",
      heading: "title",
      header: "title",
      h1: "title",
      h2: "title",
      h3: "title",

      // 列表类型
      list: "list",
      list_item: "list",
      ordered_list: "list",
      unordered_list: "list",

      // 表格类型
      table: "table",

      // 公式类型
      equation: "formula",
      formula: "formula",
      math: "formula",

      // 图片类型
      figure: "image",
      image: "image",
      caption: "text",
      figure_caption: "text",
    };

    const normalized = ocrType.toLowerCase().trim();
    const mappedType = typeMap[normalized] || "text"; // 默认当作文本处理

    if (!typeMap[normalized]) {
      ztoolkit.log(
        `[OCRService] Unknown OCR type "${ocrType}", mapping to text`,
      );
    }

    return mappedType;
  }

  /**
   * 提取元数据
   */
  private extractMetadata(block: any): ContentBlock["metadata"] {
    const metadata: ContentBlock["metadata"] = {};

    // 根据类型提取不同的元数据
    if (block.type === "title" && block.level) {
      metadata.level = block.level;
    }

    if (block.type === "list" && block.list_type) {
      metadata.listType =
        block.list_type === "ordered" ? "ordered" : "unordered";
    }

    if (block.type === "equation" || block.type === "formula") {
      metadata.formulaType = block.inline ? "inline" : "block";
    }

    if (block.type === "table" && block.format) {
      metadata.tableFormat = block.format;
    }

    if (block.type === "figure" || block.type === "image") {
      metadata.imagePath = block.image_path;
    }

    // 保存原始类型
    metadata.originalType = block.type;

    return metadata;
  }

  /**
   * 包装错误为 OCRError
   */
  private wrapError(error: any): OCRError {
    if (error instanceof Error) {
      const ocrError = new Error(error.message) as OCRError;
      ocrError.name = "OCRError";

      // 提供更友好的错误消息
      const msg = error.message;
      if (
        msg.includes("Failed to read PDF file") ||
        msg.includes("File not found")
      ) {
        ocrError.code = "FILE_READ_ERROR";
        ocrError.message = `无法读取 PDF 文件：${msg}\n\n请确保：\n1. 文件未损坏且可以访问\n2. 文件路径正确\n3. 有读取文件的权限`;
      } else if (
        msg.includes("Failed to encode") ||
        msg.includes("result is empty")
      ) {
        ocrError.code = "ENCODING_ERROR";
        ocrError.message = `文件编码失败：${msg}\n\n请检查文件格式是否正确。`;
      } else if (
        msg.includes("OCR API request failed") ||
        msg.includes("errorCode")
      ) {
        ocrError.code = "API_ERROR";
        ocrError.message = `OCR 识别服务请求失败：${msg}\n\n请检查：\n1. OCR API URL 是否正确\n2. Token 是否有效\n3. 网络连接是否正常\n4. 服务是否可用`;
      } else if (msg.includes("timeout") || msg.includes("超时")) {
        ocrError.code = "TIMEOUT_ERROR";
        ocrError.message = `OCR 识别超时：${msg}\n\n文件可能过大或网络速度较慢，请：\n1. 尝试增加超时时间（在设置中）\n2. 检查网络连接\n3. 稍后重试`;
      } else if (msg.includes("Network") || msg.includes("网络")) {
        ocrError.code = "NETWORK_ERROR";
        ocrError.message = `网络连接失败：${msg}\n\n请检查：\n1. 网络连接是否正常\n2. 是否可以访问 OCR 服务地址\n3. 防火墙或代理设置`;
      } else {
        ocrError.code = "OCR_ERROR";
      }

      ocrError.stack = error.stack;
      ocrError.details = {
        originalError: error.message,
        originalStack: error.stack,
        originalName: error.name,
      };
      return ocrError;
    }

    const ocrError = new Error(`OCR 处理失败：${String(error)}`) as OCRError;
    ocrError.name = "OCRError";
    ocrError.code = "UNKNOWN_ERROR";
    ocrError.details = {
      error: String(error),
    };
    return ocrError;
  }

  /**
   * 测试连接
   */
  async testConnection(): Promise<boolean> {
    try {
      // 创建一个小的测试图片（1x1 白色像素）
      const testImageBase64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

      const requestBody: OCRRequest = {
        file: testImageBase64,
        fileType: 1, // 图片
      };

      const response = await apiClient.post<OCRResponse>(
        this.config.apiUrl,
        requestBody,
        {
          headers: {
            Authorization: `token ${this.config.token}`,
            "Content-Type": "application/json",
          },
          timeout: 30000,
          maxRetries: 1,
        },
      );

      return response.ok && response.data?.errorCode === 0;
    } catch (error) {
      ztoolkit.log("[OCRService] Connection test failed:", error);
      return false;
    }
  }
}

/**
 * 创建 OCR 服务实例
 */
export function createOCRService(config: OCRConfig): OCRService {
  return new OCRService(config);
}
