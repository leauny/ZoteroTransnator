/**
 * Zotero 笔记生成器
 * 将处理结果生成双语 Markdown 并转换为 Zotero 笔记
 */

import type { ContentBlock } from "../types/content";
import type { ProcessResult } from "../types/action";

/**
 * 笔记生成器类
 */
export class NoteGenerator {
  /**
   * 合并原文和处理结果，生成双语 Markdown
   */
  generateMarkdown(blocks: ContentBlock[], results: ProcessResult[]): string {
    if (blocks.length !== results.length) {
      throw new Error("Blocks and results length mismatch");
    }

    let markdown = "";

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const result = results[i];

      // 输出原文
      markdown += this.formatOriginalContent(block);
      markdown += "\n\n";

      // 输出处理后的内容
      if (result.success && (result.processed || result.annotation)) {
        markdown += this.formatProcessedContent(result);
        markdown += "\n\n";
      }
    }

    return markdown.trim();
  }

  /**
   * 格式化原文内容
   */
  private formatOriginalContent(block: ContentBlock): string {
    // 根据类型决定是否需要特殊格式
    switch (block.type) {
      case "title":
        // 标题保持原样
        return block.content;

      case "formula":
        // 公式保持原样（假设已经是 LaTeX 格式）
        return block.content;

      default:
        // 其他内容直接输出
        return block.content;
    }
  }

  /**
   * 格式化处理后的内容
   */
  private formatProcessedContent(result: ProcessResult): string {
    const { processed, annotation, format } = result;

    switch (format) {
      case "quote":
        // 引用块格式
        if (annotation && processed) {
          return `> ${annotation} ${processed}`;
        } else if (processed) {
          return `> ${processed}`;
        } else if (annotation) {
          return `> ${annotation}`;
        }
        return "";

      case "italic":
        // 斜体格式（用于标题翻译）
        return processed ? `*${processed}*` : "";

      case "annotation":
        // 纯注释
        return annotation ? `> ${annotation}` : "";

      case "none":
      default:
        // 无特殊格式
        return processed || annotation || "";
    }
  }

  /**
   * 将 Markdown 转换为 HTML
   */
  markdownToHTML(markdown: string): string {
    // 简单的 Markdown 转 HTML
    // 实际项目中可以使用 marked 或 markdown-it 库

    let html = markdown;

    // 标题转换
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");

    // 引用块转换
    html = html.replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>");

    // 斜体转换
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    // 粗体转换
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

    // 段落转换
    html = html
      .split("\n\n")
      .map((para) => {
        // 跳过已经是 HTML 标签的段落
        if (para.trim().startsWith("<")) {
          return para;
        }
        return `<p>${para.replace(/\n/g, "<br>")}</p>`;
      })
      .join("\n");

    // LaTeX 公式保持原样（Zotero 可能需要 MathJax）
    // 这里保持 $$ ... $$ 格式，Zotero 会处理

    return html;
  }

  /**
   * 创建 Zotero 笔记
   */
  async createZoteroNote(
    parentItem: Zotero.Item,
    markdown: string,
    title?: string,
  ): Promise<Zotero.Item> {
    try {
      // 转换 Markdown 为 HTML
      const html = this.markdownToHTML(markdown);

      // 创建笔记
      const note = new Zotero.Item("note");
      note.libraryID = parentItem.libraryID;
      note.parentItemID = parentItem.id;

      // 设置笔记内容
      note.setNote(html);

      // 保存笔记
      await note.saveTx();

      // 添加标签
      note.addTag("translated", 0);
      note.addTag("ocr-generated", 0);
      await note.saveTx();

      ztoolkit.log(`[NoteGenerator] Note created: ${note.id}`);

      return note;
    } catch (error) {
      ztoolkit.log("[NoteGenerator] Error creating note:", error);
      throw new Error(
        `Failed to create Zotero note: ${(error as Error).message}`,
      );
    }
  }

  /**
   * 在侧边栏打开笔记
   */
  openNoteInSidebar(noteItem: Zotero.Item): void {
    try {
      // 选中笔记
      const ZoteroPane = (Zotero as any).getActiveZoteroPane();
      if (ZoteroPane) {
        ZoteroPane.selectItem(noteItem.id);
      }

      ztoolkit.log(`[NoteGenerator] Note opened in sidebar`);
    } catch (error) {
      ztoolkit.log("[NoteGenerator] Error opening note:", error);
    }
  }

  /**
   * 生成笔记标题
   */
  generateNoteTitle(pdfItem: Zotero.Item): string {
    const fileName = pdfItem.getField("title") || "document";
    return `[译] ${fileName}`;
  }
}

/**
 * 创建笔记生成器实例
 */
export function createNoteGenerator(): NoteGenerator {
  return new NoteGenerator();
}
