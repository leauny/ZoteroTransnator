/**
 * Actions 模块导出
 */

export { BaseAction, ActionFactory, getActionFactory } from "./base";
export { TranslateAction } from "./translateAction";
export { ExplainFormulaAction } from "./explainFormulaAction";
export { KeepOriginalAction } from "./keepOriginalAction";
import { TranslateAction } from "./translateAction";
import { ExplainFormulaAction } from "./explainFormulaAction";
import { KeepOriginalAction } from "./keepOriginalAction";
import { getActionFactory } from "./base";
/**
 * 注册所有默认 Actions
 */
export function registerDefaultActions(): void {
  const factory = getActionFactory();

  // 注册翻译 Action
  factory.register(new TranslateAction());

  // 注册公式解释 Action
  factory.register(new ExplainFormulaAction());

  // 注册保留原文 Action
  factory.register(new KeepOriginalAction());

  ztoolkit.log("[Actions] Default actions registered");
}
