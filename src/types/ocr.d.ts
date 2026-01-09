/**
 * OCR 服务类型定义
 * 基于百度 PaddleOCR-VL API
 */

/**
 * OCR 请求参数
 */
export interface OCRRequest {
  /** 文件内容（Base64 编码）或 URL */
  file: string;

  /** 文件类型：0=PDF, 1=图片 */
  fileType: 0 | 1;

  /** 是否使用文档方向分类 */
  useDocOrientationClassify?: boolean;

  /** 是否使用文档扭曲矫正 */
  useDocUnwarping?: boolean;

  /** 是否使用版面检测 */
  useLayoutDetection?: boolean;

  /** 是否使用图表识别 */
  useChartRecognition?: boolean;

  /** 是否美化 Markdown */
  prettifyMarkdown?: boolean;

  /** 是否显示公式编号 */
  showFormulaNumber?: boolean;

  /** 是否返回可视化结果 */
  visualize?: boolean;

  /** 版面区域过滤强度 (0-1) */
  layoutThreshold?: number;

  /** 其他参数 */
  [key: string]: any;
}

/**
 * OCR 页面块
 */
export interface OCRPageBlock {
  /** 块类型 */
  type: string; // 'text' | 'title' | 'table' | 'figure' | 'equation' | 'list' 等

  /** 文本内容 */
  text: string;

  /** 边界框 [x1, y1, x2, y2] */
  bbox: number[];

  /** 子块 */
  children?: OCRPageBlock[];

  /** 其他属性 */
  [key: string]: any;
}

/**
 * OCR 解析结果（单页）
 */
export interface OCRLayoutResult {
  /** Markdown 结果 */
  markdown: {
    /** Markdown 文本 */
    text: string;

    /** 图片映射（相对路径 -> Base64） */
    images: Record<string, string>;
  };

  /** 简化的结构化结果 */
  prunedResult: {
    /**
     * 解析结果列表（原始 OCR API 返回的块数据）
     * PaddleOCR API 返回的字段包括：
     * - block_label: 块类型标签（text, title, figure, table 等）
     * - block_content: 块文本内容
     * - block_bbox: 块的边界框坐标 [x1, y1, x2, y2]
     * - block_id: 块的唯一标识
     * - block_order: 块的顺序
     * - group_id: 块所属的组 ID
     */
    parsing_res_list: any;

    /** 页码索引 */
    page_index: number;

    /** 页面块数组 */
    page_blocks: OCRPageBlock[];

    /** 是否为段落开始 */
    isStart: boolean;

    /** 是否为段落结束 */
    isEnd: boolean;
  };

  /** 输出图片（可视化结果） */
  outputImages?: Record<string, string>;

  /** 输入图片 */
  inputImage?: string;
}

/**
 * OCR 完整响应
 */
export interface OCRResponse {
  /** 请求 UUID */
  logId: string;

  /** 错误码（0 表示成功） */
  errorCode: number;

  /** 错误消息 */
  errorMsg: string;

  /** 结果数据 */
  result: {
    /** 版面解析结果（每页一个元素） */
    layoutParsingResults: OCRLayoutResult[];

    /** 输入数据信息 */
    dataInfo: {
      /** 文件类型 */
      fileType: number;

      /** 页数（PDF） */
      numPages?: number;
    };
  };
}

/**
 * OCR 服务配置
 */
export interface OCRConfig {
  /** API URL */
  apiUrl: string;

  /** 访问令牌 */
  token: string;

  /** 默认请求选项 */
  defaultOptions?: Partial<OCRRequest>;

  /** 超时时间（毫秒） */
  timeout?: number;

  /** 最大重试次数 */
  maxRetries?: number;
}

/**
 * OCR 处理选项
 */
export interface OCRProcessOptions {
  /** 是否处理所有页（false 则只处理前 10 页） */
  processAllPages?: boolean;

  /** 最大页数限制 */
  maxPages?: number;
}

/**
 * OCR 错误类型
 */
export class OCRError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any,
  ) {
    super(message);
    this.name = "OCRError";
  }
}
