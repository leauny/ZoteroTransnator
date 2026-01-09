/**
 * 模块初始化和导出
 */

// Actions
export { registerDefaultActions, getActionFactory } from "./actions";

// Services
export { createOCRService } from "./ocrService";
export {
  createTranslationService,
  createTranslationServiceFromPrefs,
} from "./translationService";

// Processors
export {
  createContentProcessor,
  type ContentProcessorOptions,
} from "./contentProcessor";

// Note Generator
export { createNoteGenerator } from "./noteGenerator";

// PDF Processor
export { createPDFProcessor } from "./pdfProcessor";

// UI Components
export * from "./ui";

import { registerDefaultActions } from "./actions";

/**
 * 初始化所有模块
 */
export function initializeModules(): void {
  // 注册默认 Actions
  registerDefaultActions();

  ztoolkit.log("[Modules] All modules initialized");
}
