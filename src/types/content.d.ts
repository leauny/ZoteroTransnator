/**
 * 内容类型定义
 * 基于 PaddleOCR-VL 的识别结果
 */

/**
 * 内容块类型
 */
export type ContentType =
  | "text" // 普通文本段落
  | "title" // 标题
  | "list" // 列表
  | "table" // 表格
  | "formula" // LaTeX 公式
  | "image" // 图片
  | "unknown"; // 未知类型

/**
 * 内容块
 * 从 OCR 结果解析得到的结构化内容单元
 */
export interface ContentBlock {
  /** 唯一标识符 */
  id: string;

  /** 内容类型 */
  type: ContentType;

  /** 内容文本 */
  content: string;

  /** 所在页码（从 0 开始） */
  pageIndex: number;

  /** 边界框坐标 [x1, y1, x2, y2] */
  bbox?: number[];

  /** 附加元数据 */
  metadata?: {
    /** 标题层级（仅 title 类型） */
    level?: number;

    /** 列表类型（仅 list 类型） */
    listType?: "ordered" | "unordered";

    /** 公式类型（仅 formula 类型） */
    formulaType?: "inline" | "block";

    /** 表格格式（仅 table 类型） */
    tableFormat?: "markdown" | "html";

    /** 图片路径（仅 image 类型） */
    imagePath?: string;

    /** 其他扩展字段 */
    [key: string]: any;
  };
}

/**
 * 内容块数组（整个文档的内容）
 */
export type ContentBlocks = ContentBlock[];

/**
 * 处理上下文
 * 提供给 Action 的上下文信息
 */
export interface ProcessContext {
  /** 目标语言 */
  targetLang: string;

  /** 源语言（可选，自动检测） */
  sourceLang?: string;

  /** 翻译服务配置 */
  translationService: {
    type: "deepl" | "openai";
    instance: any; // ITranslationService 实例
  };

  /** 处理选项 */
  options: {
    /** 是否翻译表格 */
    translateTables: boolean;

    /** 是否解释公式 */
    explainFormulas: boolean;

    /** 批处理大小 */
    batchSize: number;

    /** 其他选项 */
    [key: string]: any;
  };

  /** 进度回调 */
  onProgress?: (progress: ProcessProgress) => void;
}

/**
 * 处理进度
 */
export interface ProcessProgress {
  /** 当前阶段 */
  stage: string;

  /** 当前进度（0-100） */
  percent: number;

  /** 已处理块数 */
  processedBlocks: number;

  /** 总块数 */
  totalBlocks: number;

  /** 当前处理的块 */
  currentBlock?: ContentBlock;

  /** 进度消息 */
  message?: string;
}

/**
 * 处理结果
 */
export interface ProcessingResult {
  /** 原始内容块 */
  blocks: ContentBlock[];

  /** 处理结果 */
  results: import("./action").ProcessResult[];

  /** 费用信息 */
  cost: {
    ocr: number;
    translation: number;
    total: number;
    currency: string;
    characterCount?: number;
  };

  /** 统计信息 */
  statistics: {
    totalBlocks: number;
    successfulBlocks: number;
    failedBlocks: number;
    duration: number; // 毫秒
  };
}
