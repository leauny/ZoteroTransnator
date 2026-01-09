/**
 * 对话框 UI 组件
 */

/**
 * 费用预估对话框
 */
export class CostEstimateDialog {
  /**
   * 显示费用预估对话框
   */
  async show(estimate: {
    totalCost: number;
    ocrCost: number;
    translationCost: number;
    currency: string;
    characterCount: number;
    blockCount: number;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      const dialogData: { confirmed?: boolean } = {};

      const dialogHelper = new ztoolkit.Dialog(8, 2)
        .addCell(0, 0, {
          tag: "h2",
          properties: { innerHTML: "费用预估" },
          styles: {
            margin: "0 0 20px 0",
            fontSize: "1.5em",
          },
        })
        .addCell(1, 0, {
          tag: "div",
          styles: {
            borderBottom: "1px solid #ddd",
            padding: "12px 0",
            display: "flex",
            justifyContent: "space-between",
          },
          children: [
            {
              tag: "span",
              properties: { innerHTML: "内容块数量" },
              styles: { fontSize: "1.05em" },
            },
            {
              tag: "span",
              properties: {
                innerHTML: String(estimate.blockCount),
              },
              styles: { fontSize: "1.05em", fontWeight: "bold" },
            },
          ],
        })
        .addCell(2, 0, {
          tag: "div",
          styles: {
            borderBottom: "1px solid #ddd",
            padding: "12px 0",
            display: "flex",
            justifyContent: "space-between",
          },
          children: [
            {
              tag: "span",
              properties: { innerHTML: "字符数量" },
              styles: { fontSize: "1.05em" },
            },
            {
              tag: "span",
              properties: {
                innerHTML: estimate.characterCount.toLocaleString(),
              },
              styles: { fontSize: "1.05em", fontWeight: "bold" },
            },
          ],
        })
        .addCell(3, 0, {
          tag: "div",
          styles: {
            borderBottom: "1px solid #ddd",
            padding: "12px 0",
            display: "flex",
            justifyContent: "space-between",
          },
          children: [
            {
              tag: "span",
              properties: { innerHTML: "OCR 费用" },
              styles: { fontSize: "1.05em" },
            },
            {
              tag: "span",
              properties: {
                innerHTML: `${estimate.currency} ${estimate.ocrCost.toFixed(4)}`,
              },
              styles: { fontSize: "1.05em" },
            },
          ],
        })
        .addCell(4, 0, {
          tag: "div",
          styles: {
            borderBottom: "1px solid #ddd",
            padding: "12px 0",
            display: "flex",
            justifyContent: "space-between",
          },
          children: [
            {
              tag: "span",
              properties: { innerHTML: "翻译费用" },
              styles: { fontSize: "1.05em" },
            },
            {
              tag: "span",
              properties: {
                innerHTML: `${estimate.currency} ${estimate.translationCost.toFixed(4)}`,
              },
              styles: { fontSize: "1.05em" },
            },
          ],
        })
        .addCell(5, 0, {
          tag: "div",
          styles: {
            padding: "12px 0",
            display: "flex",
            justifyContent: "space-between",
          },
          children: [
            {
              tag: "span",
              properties: { innerHTML: "总费用" },
              styles: { fontSize: "1.15em", fontWeight: "bold" },
            },
            {
              tag: "span",
              properties: {
                innerHTML: `${estimate.currency} ${estimate.totalCost.toFixed(4)}`,
              },
              styles: {
                fontSize: "1.3em",
                fontWeight: "bold",
                color: "#e74c3c",
              },
            },
          ],
        })
        .addCell(6, 0, {
          tag: "div",
          properties: {
            innerHTML:
              "<strong>注意：</strong>这是预估费用，实际费用可能略有不同。",
          },
          styles: {
            marginTop: "20px",
            padding: "15px",
            background: "#f0f0f0",
            borderRadius: "4px",
            fontSize: "1em",
          },
        })
        .addButton("取消", "cancel", {
          callback: () => {
            dialogData.confirmed = false;
          },
        })
        .addButton("确认并继续", "confirm", {
          callback: () => {
            dialogData.confirmed = true;
          },
        })
        .setDialogData(dialogData)
        .open("费用预估", {
          width: 650,
          height: 450,
          resizable: true,
          centerscreen: true,
        });

      dialogHelper.dialogData.unloadCallback = () => {
        resolve(dialogData.confirmed || false);
      };
    });
  }
}

/**
 * 进度对话框
 */
export class ProgressDialog {
  private dialogHelper?: any;
  private cancelled = false;

  /**
   * 显示进度对话框
   */
  show(): void {
    const dialogData: any = {
      stage: "准备中...",
      percent: 0,
      message: "等待开始...",
      successCount: 0,
      failedCount: 0,
    };

    this.dialogHelper = new ztoolkit.Dialog(7, 1)
      .addCell(0, 0, {
        tag: "h2",
        properties: { innerHTML: "处理中..." },
        styles: {
          margin: "0 0 20px 0",
          fontSize: "1.5em",
        },
      })
      .addCell(1, 0, {
        tag: "div",
        id: "stage-info",
        attributes: {
          "data-bind": "stage",
          "data-prop": "innerHTML",
        },
        properties: { innerHTML: "准备中..." },
        styles: {
          margin: "20px 0",
          fontSize: "1.1em",
          fontWeight: "bold",
        },
      })
      .addCell(2, 0, {
        tag: "div",
        styles: { margin: "20px 0" },
        children: [
          {
            tag: "div",
            styles: {
              width: "100%",
              background: "#e0e0e0",
              borderRadius: "10px",
              overflow: "hidden",
            },
            children: [
              {
                tag: "div",
                id: "progress-bar",
                styles: {
                  width: "0%",
                  height: "30px",
                  background: "linear-gradient(to right, #3498db, #2ecc71)",
                  transition: "width 0.3s",
                },
              },
            ],
          },
          {
            tag: "div",
            id: "progress-text",
            properties: { innerHTML: "0%" },
            styles: {
              marginTop: "10px",
              textAlign: "center",
              fontSize: "1.2em",
              fontWeight: "bold",
            },
          },
        ],
      })
      .addCell(3, 0, {
        tag: "div",
        id: "message-info",
        attributes: {
          "data-bind": "message",
          "data-prop": "innerHTML",
        },
        properties: { innerHTML: "等待开始..." },
        styles: {
          margin: "20px 0",
          padding: "10px",
          background: "#f8f9fa",
          borderRadius: "4px",
          minHeight: "40px",
          fontSize: "0.9em",
          color: "#666",
        },
      })
      .addCell(4, 0, {
        tag: "div",
        styles: {
          margin: "20px 0",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
          fontSize: "0.9em",
        },
        children: [
          {
            tag: "div",
            styles: {
              padding: "10px",
              background: "#e8f5e9",
              borderRadius: "4px",
            },
            children: [
              {
                tag: "div",
                properties: { innerHTML: "成功" },
                styles: { color: "#666" },
              },
              {
                tag: "div",
                id: "success-count",
                attributes: {
                  "data-bind": "successCount",
                  "data-prop": "innerHTML",
                },
                properties: { innerHTML: "0" },
                styles: {
                  fontSize: "1.5em",
                  fontWeight: "bold",
                  color: "#4caf50",
                },
              },
            ],
          },
          {
            tag: "div",
            styles: {
              padding: "10px",
              background: "#ffebee",
              borderRadius: "4px",
            },
            children: [
              {
                tag: "div",
                properties: { innerHTML: "失败" },
                styles: { color: "#666" },
              },
              {
                tag: "div",
                id: "failed-count",
                attributes: {
                  "data-bind": "failedCount",
                  "data-prop": "innerHTML",
                },
                properties: { innerHTML: "0" },
                styles: {
                  fontSize: "1.5em",
                  fontWeight: "bold",
                  color: "#f44336",
                },
              },
            ],
          },
        ],
      })
      .addButton("取消", "cancel", {
        callback: () => {
          this.cancelled = true;
        },
      })
      .setDialogData(dialogData)
      .open("处理进度", {
        width: 700,
        height: 550,
        resizable: true,
        centerscreen: true,
      });
  }

  /**
   * 更新进度
   */
  updateProgress(progress: {
    stage: string;
    percent: number;
    message?: string;
    successCount?: number;
    failedCount?: number;
  }): void {
    if (!this.dialogHelper?.window) return;

    const doc = this.dialogHelper.window.document;

    // 更新阶段信息
    if (this.dialogHelper.dialogData) {
      this.dialogHelper.dialogData.stage = progress.stage;
    }

    // 更新进度条
    const progressBar = doc.getElementById("progress-bar") as HTMLElement;
    if (progressBar) {
      progressBar.style.width = `${progress.percent}%`;
    }

    // 更新百分比文本
    const progressText = doc.getElementById("progress-text");
    if (progressText) {
      progressText.innerHTML = `${Math.round(progress.percent)}%`;
    }

    // 更新消息
    if (progress.message && this.dialogHelper.dialogData) {
      this.dialogHelper.dialogData.message = progress.message;
    }

    // 更新统计
    if (progress.successCount !== undefined && this.dialogHelper.dialogData) {
      this.dialogHelper.dialogData.successCount = progress.successCount;
    }

    if (progress.failedCount !== undefined && this.dialogHelper.dialogData) {
      this.dialogHelper.dialogData.failedCount = progress.failedCount;
    }
  }

  /**
   * 检查是否已取消
   */
  isCancelled(): boolean {
    return this.cancelled;
  }

  /**
   * 关闭对话框
   */
  close(): void {
    if (this.dialogHelper?.window) {
      this.dialogHelper.window.close();
      this.dialogHelper = undefined;
    }
  }
}

/**
 * 加载提示对话框
 */
export class LoadingDialog {
  private dialogHelper?: any;
  private rotationInterval?: any;

  /**
   * 显示加载对话框
   */
  show(
    options: {
      title?: string;
      message?: string;
    } = {},
  ): void {
    const dialogData: any = {
      message: options.message || "正在处理，请稍候...",
    };

    this.dialogHelper = new ztoolkit.Dialog(3, 1)
      .addCell(0, 0, {
        tag: "h2",
        properties: { innerHTML: options.title || "加载中" },
        styles: {
          margin: "0 0 20px 0",
          fontSize: "1.5em",
          textAlign: "center",
        },
      })
      .addCell(1, 0, {
        tag: "div",
        styles: {
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          margin: "30px 0",
        },
        children: [
          {
            tag: "div",
            id: "loading-spinner",
            styles: {
              width: "50px",
              height: "50px",
              border: "5px solid #f3f3f3",
              borderTop: "5px solid #3498db",
              borderRadius: "50%",
              transition: "transform 0.05s linear",
            },
          },
        ],
      })
      .addCell(2, 0, {
        tag: "div",
        id: "loading-message",
        attributes: {
          "data-bind": "message",
          "data-prop": "innerHTML",
        },
        properties: { innerHTML: dialogData.message },
        styles: {
          margin: "20px 0",
          textAlign: "center",
          fontSize: "1.1em",
          color: "#666",
        },
      })
      .setDialogData(dialogData)
      .open(options.title || "加载中", {
        width: 500,
        height: 250,
        resizable: false,
        centerscreen: true,
        noDialogMode: true,
      });

    // 使用setTimeout确保DOM完全加载后再启动动画
    setTimeout(() => {
      if (!this.dialogHelper?.window) return;

      const doc = this.dialogHelper.window.document;
      const spinner = doc.getElementById("loading-spinner");

      if (spinner) {
        // 使用JavaScript实现平滑旋转
        let rotation = 0;
        const win = this.dialogHelper.window;
        const animate = () => {
          rotation = (rotation + 3) % 360;
          spinner.style.transform = `rotate(${rotation}deg)`;
          this.rotationInterval = win.requestAnimationFrame(animate);
        };

        // 启动动画
        animate();

        ztoolkit.log("[LoadingDialog] Rotation animation started");
      } else {
        ztoolkit.log("[LoadingDialog] Spinner element not found");
      }
    }, 50);
  }

  /**
   * 更新消息
   */
  updateMessage(message: string): void {
    if (!this.dialogHelper?.window) return;

    if (this.dialogHelper.dialogData) {
      this.dialogHelper.dialogData.message = message;
    }
  }

  /**
   * 关闭对话框
   */
  close(): void {
    // 清除旋转动画
    if (this.rotationInterval && this.dialogHelper?.window) {
      this.dialogHelper.window.cancelAnimationFrame(this.rotationInterval);
      this.rotationInterval = undefined;
    }

    if (this.dialogHelper?.window) {
      this.dialogHelper.window.close();
      this.dialogHelper = undefined;
    }
  }
}

/**
 * 显示简单的提示对话框
 */
export function showAlert(title: string, message: string): void {
  const win = Zotero.getMainWindow();
  const prompts = (Components.classes as any)[
    "@mozilla.org/embedcomp/prompt-service;1"
  ].getService((Components.interfaces as any).nsIPromptService);
  prompts.alert(win, title, message);
}

/**
 * 显示确认对话框
 */
export function showConfirm(title: string, message: string): boolean {
  const win = Zotero.getMainWindow();
  const prompts = (Components.classes as any)[
    "@mozilla.org/embedcomp/prompt-service;1"
  ].getService((Components.interfaces as any).nsIPromptService);
  return prompts.confirm(win, title, message);
}

/**
 * 显示错误对话框
 */
export function showError(title: string, error: Error): void {
  const message = `${error.message}\n\n${error.stack || ""}`;
  showAlert(title, message);
}
