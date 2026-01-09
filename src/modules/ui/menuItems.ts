/**
 * 菜单项注册
 */

import { createPDFProcessor } from "../pdfProcessor";
import {
  CostEstimateDialog,
  ProgressDialog,
  LoadingDialog,
  showAlert,
  showError,
  showConfirm,
} from "./dialogs";
import { ConfigManager } from "../../utils/configManager";
import { getPref } from "../../utils/prefs";
import { getString } from "../../utils/locale";

/**
 * 注册右键菜单项
 */
export function registerContextMenuItems(): void {
  try {
    ztoolkit.log("[MenuItems] Registering context menu items");

    // 注册 PDF 项目右键菜单
    ztoolkit.Menu.register("item", {
      tag: "menuitem",
      id: "zotero-transnator-translate-pdf",
      label: "转换并翻译 PDF",
      icon: "chrome://zotero/skin/translate.png",
      commandListener: (event) => {
        handleTranslatePDF();
      },
      getVisibility: (element, event) => {
        try {
          // 只在选中 PDF 附件时显示
          const ZoteroPane = (Zotero as any).getActiveZoteroPane();
          if (!ZoteroPane) return false;
          const selectedItems = ZoteroPane.getSelectedItems();
          return (
            selectedItems.length > 0 &&
            selectedItems.every(
              (item: any) =>
                item.isAttachment() &&
                item.attachmentContentType === "application/pdf",
            )
          );
        } catch (error) {
          ztoolkit.log(
            "[MenuItems] Error in getVisibility:",
            (error as Error).message,
          );
          return false;
        }
      },
    });

    // 注册批量处理菜单项
    ztoolkit.Menu.register("item", {
      tag: "menuitem",
      id: "zotero-transnator-batch-translate",
      label: "批量转换并翻译",
      icon: "chrome://zotero/skin/translate.png",
      commandListener: (event) => {
        handleBatchTranslatePDF();
      },
      getVisibility: (element, event) => {
        try {
          // 选中多个 PDF 时显示
          const ZoteroPane = (Zotero as any).getActiveZoteroPane();
          if (!ZoteroPane) return false;
          const selectedItems = ZoteroPane.getSelectedItems();
          return (
            selectedItems.length > 1 &&
            selectedItems.every(
              (item: any) =>
                item.isAttachment() &&
                item.attachmentContentType === "application/pdf",
            )
          );
        } catch (error) {
          ztoolkit.log(
            "[MenuItems] Error in batch getVisibility:",
            (error as Error).message,
          );
          return false;
        }
      },
    });

    ztoolkit.log("[MenuItems] Context menu items registered");
  } catch (error) {
    ztoolkit.log(
      "[MenuItems] Error registering menu items:",
      (error as Error).message,
    );
    ztoolkit.log("[MenuItems] Stack:", (error as Error).stack);
  }
}

/**
 * 处理单个 PDF 翻译
 */
async function handleTranslatePDF(): Promise<void> {
  ztoolkit.log("[MenuItems] handleTranslatePDF called");

  try {
    const ZoteroPane = (Zotero as any).getActiveZoteroPane();
    if (!ZoteroPane) {
      ztoolkit.log("[MenuItems] Cannot get ZoteroPane");
      showAlert(
        getString("dialog-error-title"),
        getString("message-no-zotero-pane"),
      );
      return;
    }

    const selectedItems = ZoteroPane.getSelectedItems();
    ztoolkit.log("[MenuItems] Selected items:", selectedItems.length);

    if (selectedItems.length === 0) {
      showAlert(
        getString("dialog-error-title"),
        getString("message-no-pdf-selected"),
      );
      return;
    }

    const item = selectedItems[0];
    ztoolkit.log("[MenuItems] Processing item:", item.id);

    // 验证配置
    ztoolkit.log("[MenuItems] Creating PDF processor");
    const processor = createPDFProcessor();

    ztoolkit.log("[MenuItems] Validating configuration");
    const validation = processor.validateConfiguration();
    ztoolkit.log("[MenuItems] Validation result:", validation);

    if (!validation.valid) {
      ztoolkit.log("[MenuItems] Configuration invalid, showing alert");
      try {
        showAlert(
          getString("dialog-config-error-title"),
          `请先在设置中配置以下项目：\n\n${validation.errors.join("\n")}`,
        );
      } catch (alertError) {
        ztoolkit.log("[MenuItems] Error showing alert:", alertError);
        ztoolkit.log("[MenuItems] Error type:", typeof alertError);
        ztoolkit.log(
          "[MenuItems] Error message:",
          (alertError as Error)?.message,
        );
        // 如果 showAlert 失败，使用 nsIPromptService 作为备用
        try {
          ztoolkit.log("[MenuItems] Trying nsIPromptService...");
          const win = Zotero.getMainWindow();
          ztoolkit.log("[MenuItems] Got main window:", !!win);

          const prompts = (Components.classes as any)[
            "@mozilla.org/embedcomp/prompt-service;1"
          ].getService((Components.interfaces as any).nsIPromptService);
          ztoolkit.log("[MenuItems] Got prompts service:", !!prompts);

          prompts.alert(
            win,
            "配置错误",
            `请先在设置中配置以下项目：\n\n${validation.errors.join("\n")}`,
          );
          ztoolkit.log(
            "[MenuItems] Alert shown successfully via prompts service",
          );
        } catch (promptError) {
          ztoolkit.log("[MenuItems] Error with prompts service:", promptError);
          ztoolkit.log("[MenuItems] Prompt error type:", typeof promptError);
          ztoolkit.log(
            "[MenuItems] Prompt error message:",
            (promptError as Error)?.message,
          );

          // 最后的备用方案：使用 Services.prompt
          try {
            ztoolkit.log("[MenuItems] Trying Services.prompt...");
            const Services = (ztoolkit.getGlobal("Services") ||
              (globalThis as any).Services) as any;
            if (Services?.prompt) {
              Services.prompt.alert(
                Zotero.getMainWindow(),
                "配置错误",
                `请先在设置中配置以下项目：\n\n${validation.errors.join("\n")}`,
              );
              ztoolkit.log("[MenuItems] Alert shown via Services.prompt");
            } else {
              ztoolkit.log("[MenuItems] Services.prompt not available");
            }
          } catch (servicesError) {
            ztoolkit.log("[MenuItems] Services.prompt error:", servicesError);
          }
        }
      }
      return;
    }

    // 检查是否需要显示费用预估
    const showCostEstimate = getPref("ui.showCostEstimate") as boolean;
    ztoolkit.log("[MenuItems] Show cost estimate:", showCostEstimate);

    if (showCostEstimate) {
      // 显示加载提示
      ztoolkit.log("[MenuItems] Estimating cost...");
      const loadingDialog = new LoadingDialog();
      loadingDialog.show({
        title: "正在分析PDF",
        message: "正在分析PDF内容并计算费用预估，这可能需要一些时间...",
      });

      try {
        const costResult = await processor.estimateCost(item);

        // 关闭加载对话框
        loadingDialog.close();

        if (!costResult.success) {
          ztoolkit.log("[MenuItems] Cost estimation failed:", costResult.error);
          const errorMsg = costResult.error?.message || "未知错误";
          showAlert(
            getString("dialog-cost-estimate-failed-title"),
            `无法估算处理费用：\n\n${errorMsg}\n\n您可以在设置中关闭费用估算功能。`,
          );
          return;
        }

        ztoolkit.log("[MenuItems] Cost estimated:", costResult.estimate);
        const costDialog = new CostEstimateDialog();
        const confirmed = await costDialog.show(costResult.estimate!);

        if (!confirmed) {
          ztoolkit.log("[MenuItems] User cancelled processing");
          return;
        }
      } catch (error) {
        // 确保关闭加载对话框
        loadingDialog.close();
        throw error;
      }
    } else {
      // 直接确认
      const confirmBeforeProcess = getPref(
        "ui.confirmBeforeProcess",
      ) as boolean;

      if (confirmBeforeProcess) {
        const confirmed = showConfirm(
          "确认处理",
          "确定要处理这个 PDF 文件吗？\n\n这可能需要几分钟时间，并产生一定的 API 费用。",
        );

        if (!confirmed) {
          return;
        }
      }
    }

    // 显示进度对话框
    ztoolkit.log("[MenuItems] Creating progress dialog");
    const progressDialog = new ProgressDialog();
    progressDialog.show();
    ztoolkit.log("[MenuItems] Progress dialog shown");

    // 处理 PDF
    ztoolkit.log("[MenuItems] Starting PDF processing");
    const result = await processor.processPDFItem(item, {
      onProgress: (progress) => {
        ztoolkit.log("[MenuItems] Progress update:", progress);
        progressDialog.updateProgress({
          stage: progress.stage,
          percent: progress.percent,
          message: progress.message,
        });
      },
      onCancel: () => progressDialog.isCancelled(),
    });

    ztoolkit.log("[MenuItems] PDF processing completed:", result.success);

    // 关闭进度对话框
    progressDialog.close();

    if (result.success) {
      ztoolkit.log("[MenuItems] Processing succeeded");
      showAlert(
        getString("dialog-success-title"),
        getString("message-processing-complete"),
      );
    } else {
      ztoolkit.log("[MenuItems] Processing failed with error:", result.error);
      throw result.error || new Error("Processing failed");
    }
  } catch (error) {
    ztoolkit.log("[MenuItems] Exception caught:", error);
    ztoolkit.log("[MenuItems] Error type:", typeof error);
    ztoolkit.log("[MenuItems] Error stack:", (error as Error).stack);

    try {
      const errorMsg = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack || "" : "";
      showAlert(
        getString("dialog-processing-failed-title"),
        `处理 PDF 时发生错误：\n\n${errorMsg}${errorStack ? "\n\n" + errorStack : ""}`,
      );
    } catch (alertError) {
      ztoolkit.log("[MenuItems] Error showing error alert:", alertError);
      // 使用 nsIPromptService 作为备用方案，使用硬编码标题
      try {
        const prompts = (Components.classes as any)[
          "@mozilla.org/embedcomp/prompt-service;1"
        ].getService((Components.interfaces as any).nsIPromptService);
        const errorMsg = error instanceof Error ? error.message : String(error);
        prompts.alert(
          Zotero.getMainWindow(),
          "处理失败",
          `处理 PDF 时发生错误：\n\n${errorMsg}`,
        );
      } catch (promptError) {
        ztoolkit.log("[MenuItems] Error with prompts service:", promptError);
      }
    }
  }
}

/**
 * 处理批量 PDF 翻译
 */
async function handleBatchTranslatePDF(): Promise<void> {
  const ZoteroPane = (Zotero as any).getActiveZoteroPane();
  if (!ZoteroPane) {
    showAlert(
      getString("dialog-error-title"),
      getString("message-no-zotero-pane"),
    );
    return;
  }

  const selectedItems = ZoteroPane.getSelectedItems();
  if (selectedItems.length === 0) {
    showAlert(
      getString("dialog-error-title"),
      getString("message-no-pdf-selected"),
    );
    return;
  }

  try {
    // 验证配置
    const processor = createPDFProcessor();
    const validation = processor.validateConfiguration();

    if (!validation.valid) {
      ztoolkit.log("[MenuItems] Batch: Configuration invalid, showing alert");
      try {
        showAlert(
          getString("dialog-config-error-title"),
          `请先在设置中配置以下项目：\n\n${validation.errors.join("\n")}`,
        );
      } catch (alertError) {
        ztoolkit.log("[MenuItems] Batch: Error showing alert:", alertError);
        try {
          const prompts = (Components.classes as any)[
            "@mozilla.org/embedcomp/prompt-service;1"
          ].getService((Components.interfaces as any).nsIPromptService);
          prompts.alert(
            Zotero.getMainWindow(),
            "配置错误",
            `请先在设置中配置以下项目：\n\n${validation.errors.join("\n")}`,
          );
        } catch (promptError) {
          ztoolkit.log(
            "[MenuItems] Batch: Error with prompts service:",
            promptError,
          );
        }
      }
      return;
    }

    // 确认批量处理
    const confirmed = showConfirm(
      getString("dialog-batch-confirm-title"),
      getString("message-batch-confirm", {
        args: { count: selectedItems.length },
      }),
    );

    if (!confirmed) {
      return;
    }

    // 显示进度对话框
    const progressDialog = new ProgressDialog();
    progressDialog.show();

    let successCount = 0;
    let failedCount = 0;

    // 批量处理
    const batchResult = await processor.processPDFItems(selectedItems, {
      onProgress: (progress) => {
        const stageText = `正在处理第 ${progress.current}/${progress.total} 个文件`;
        const fileName =
          progress.currentItem.substring(0, 50) +
          (progress.currentItem.length > 50 ? "..." : "");
        const detailText = `${progress.stage} - ${fileName}`;

        progressDialog.updateProgress({
          stage: stageText,
          percent:
            ((progress.current - 1) / progress.total) * 100 +
            progress.percent / progress.total,
          message: detailText,
          successCount,
          failedCount,
        });
      },
      onCancel: () => progressDialog.isCancelled(),
    });

    // 更新统计
    successCount = batchResult.successful;
    failedCount = batchResult.failed;

    // 关闭进度对话框
    progressDialog.close();

    // 显示结果
    showAlert(
      getString("dialog-success-title"),
      getString("message-batch-complete", {
        args: {
          successful: successCount,
          failed: failedCount,
        },
      }),
    );
  } catch (error) {
    ztoolkit.log("[MenuItems] Batch error:", error);
    ztoolkit.log("[MenuItems] Batch error type:", typeof error);

    try {
      const errorMsg = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack || "" : "";
      showAlert(
        getString("message-batch-failed"),
        `批量处理 PDF 时发生错误：\n\n${errorMsg}${errorStack ? "\n\n" + errorStack : ""}`,
      );
    } catch (alertError) {
      ztoolkit.log("[MenuItems] Error showing batch error alert:", alertError);
      try {
        const prompts = (Components.classes as any)[
          "@mozilla.org/embedcomp/prompt-service;1"
        ].getService((Components.interfaces as any).nsIPromptService);
        const errorMsg = error instanceof Error ? error.message : String(error);
        prompts.alert(
          Zotero.getMainWindow(),
          "批量处理失败",
          `批量处理 PDF 时发生错误：\n\n${errorMsg}`,
        );
      } catch (promptError) {
        ztoolkit.log(
          "[MenuItems] Batch: Error with prompts service:",
          promptError,
        );
      }
    }
  }
}
