# ZoteroTransnator - PDF 智能翻译插件

> 一个强大的 Zotero 插件，自动识别 PDF 内容并生成双语笔记

[![Zotero](https://img.shields.io/badge/Zotero-7.x-blue)](https://www.zotero.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-AGPL--3.0-green)](LICENSE)

## 🚀 开发状态

**当前版本：v0.1.0 (Alpha)** | **开发进度：85%** | **核心功能完成**

✅ **已完成**：

- 完整的 OCR 识别系统（PaddleOCR-VL 集成）
- 双语翻译服务（DeepL + OpenAI）
- Action 策略模式架构
- 内容处理管线
- 双语笔记生成
- 配置管理系统
- UI 组件（菜单、对话框、进度条）
- 费用预估功能
- 批量处理支持
- 完整的配置界面

🚧 **开发中**：

- 单元测试和集成测试
- 错误处理优化
- 性能优化和缓存机制

📋 **计划中**：

- 多语言翻译支持（日语、韩语等）
- 自定义模板系统
- 云端配置同步

## ✨ 功能特性

- 🔍 **智能 OCR 识别** - 使用百度 PaddleOCR-VL 识别 PDF 内容，支持文本、标题、公式、表格、图片等多种类型
- 🌐 **多服务翻译** - 支持 DeepL 和 OpenAI 翻译服务，可自由切换
- 📝 **双语笔记** - 自动生成原文+译文的双语 Markdown 笔记，保留格式
- 🧮 **公式解释** - 使用 LLM 解释数学公式的含义（可选）
- 💰 **费用预估** - 处理前显示预估费用，避免意外开支
- 📊 **批量处理** - 支持一次处理多个 PDF 文件
- ⚙️ **灵活配置** - 丰富的配置选项，满足不同需求
- 🌍 **多语言支持** - 界面支持中英文切换

## 🎥 演示

> 演示视频和截图即将添加

## 📦 安装

### 方法 1: 从 Release 安装（推荐）

1. 下载最新的 `.xpi` 文件 from [Releases](https://github.com/YOUR_USERNAME/ZoteroTransnator/releases)
2. 打开 Zotero → 工具 → 插件
3. 点击右上角齿轮图标 → Install Add-on From File
4. 选择下载的 `.xpi` 文件

### 方法 2: 从源码构建

```bash
# 克隆仓库
git clone https://github.com/YOUR_USERNAME/ZoteroTransnator.git
cd ZoteroTransnator

# 安装依赖
npm install

# 构建插件
npm run build

# 在 build 目录找到生成的 .xpi 文件
```

## 🔧 配置

### 1. OCR 服务配置

插件使用百度 PaddleOCR-VL 服务，需要申请 API：

1. 访问 [百度智能云](https://cloud.baidu.com/)
2. 开通"文档理解"服务
3. 获取 API URL 和 Token
4. 在插件设置中填写

**示例配置：**

```
API URL: https://aip.baidubce.com/rpc/2.0/ai_custom/v1/doc_convert
API Token: 24.xxx...
```

### 2. 翻译服务配置

#### 选项 A: 使用 DeepL（推荐用于文档翻译）

1. 访问 [DeepL API](https://www.deepl.com/pro-api)
2. 注册并获取 API Key
3. 在插件设置中选择 "DeepL"
4. 填写 API Key
5. 选择是否使用免费版 API

**费用**: 免费版每月 500,000 字符，付费版 $20/百万字符

#### 选项 B: 使用 OpenAI（支持公式解释）

1. 访问 [OpenAI](https://openai.com/) 或兼容的 API 提供商
2. 获取 API Key
3. 在插件设置中选择 "OpenAI"
4. 填写 API Endpoint 和 Key
5. 选择模型（如 `gpt-4`, `gpt-3.5-turbo`）

**费用**: 按 token 计费，具体参考提供商定价

### 3. 高级选项

- **翻译表格**: 是否翻译表格内容（可能产生较多费用）
- **解释公式**: 使用 LLM 解释数学公式含义（需要 OpenAI）
- **跳过公式**: 直接跳过公式不处理
- **批处理大小**: 每批处理的内容块数量（影响速度和稳定性）
- **超时时间**: API 请求超时时间
- **最大并发数**: 同时进行的 API 请求数

### 4. 界面选项

- **显示费用预估**: 处理前显示预估费用
- **处理前确认**: 显示确认对话框

## 📖 使用方法

### 处理单个 PDF

1. 在 Zotero 库中选择一个 PDF 附件
2. 右键点击，选择 **"转换并翻译 PDF"**
3. 查看费用预估（如果启用）并确认
4. 等待处理完成
5. 生成的双语笔记会自动在侧边栏打开

### 批量处理

1. 按住 Ctrl/Cmd 选择多个 PDF 附件
2. 右键点击，选择 **"批量转换并翻译"**
3. 确认批量处理
4. 监控进度对话框
5. 处理完成后查看统计信息

### 查看生成的笔记

生成的笔记格式示例：

```markdown
# Introduction

> 简介

This paper presents a novel approach...

> 本文提出了一种新颖的方法...

## Background

_背景_

### Mathematical Formula

$$E = mc^2$$

> 这是爱因斯坦的质能方程，表示能量等于质量乘以光速的平方...
```

## 🏗️ 架构设计

### 核心模块

```
ZoteroTransnator/
├── OCR Service          - PDF 识别服务
├── Translation Service  - 翻译服务（DeepL/OpenAI）
├── Action Pattern       - 内容处理策略
│   ├── TranslateAction
│   ├── ExplainFormulaAction
│   └── KeepOriginalAction
├── Content Processor    - 内容处理协调器
├── Note Generator       - 笔记生成器
└── UI Components        - 用户界面
    ├── Context Menus
    ├── Progress Dialog
    └── Cost Estimate Dialog
```

### 数据流

```
PDF 文件
   ↓
[OCR 识别] → ContentBlock[]
   ↓
[Action 处理] → ProcessResult[]
   ↓
[Markdown 生成] → 双语文本
   ↓
[HTML 转换] → 格式化内容
   ↓
[创建笔记] → Zotero Note
```

## 🛠️ 开发

### 环境要求

- Node.js 16+
- npm 8+
- Zotero 7.x (推荐)

### 开发命令

```bash
# 安装依赖
npm install

# 开发模式（自动热重载）
npm run start

# 构建生产版本
npm run build

# 代码检查和格式化
npm run lint:check
npm run lint:fix

# 运行测试
npm run test

# 发布版本
npm run release
```

### 项目结构

```
src/
├── types/              # TypeScript 类型定义
│   ├── content.d.ts   # 内容块和处理上下文
│   ├── action.d.ts    # Action 接口
│   ├── translation.d.ts  # 翻译服务接口
│   └── ocr.d.ts       # OCR 类型
├── utils/              # 工具函数
│   ├── apiClient.ts   # HTTP 客户端
│   ├── configManager.ts  # 配置管理
│   └── prefs.ts       # 偏好设置
├── modules/            # 核心模块
│   ├── actions/       # Action 策略实现
│   │   ├── base.ts
│   │   ├── translateAction.ts
│   │   ├── explainFormulaAction.ts
│   │   └── keepOriginalAction.ts
│   ├── translationService/  # 翻译服务
│   │   ├── deeplService.ts
│   │   ├── openaiService.ts
│   │   └── index.ts (工厂)
│   ├── ui/            # UI 组件
│   │   ├── dialogs.ts
│   │   └── menuItems.ts
│   ├── ocrService.ts      # OCR 服务
│   ├── contentProcessor.ts  # 内容处理器
│   ├── noteGenerator.ts     # 笔记生成器
│   └── pdfProcessor.ts      # PDF 处理主流程
└── hooks.ts           # 插件生命周期钩子

addon/
├── content/           # XUL 界面文件
│   └── preferences.xhtml  # 配置界面
└── locale/            # 本地化文件
    ├── en-US/
    └── zh-CN/

typings/              # 全局类型定义
doc/                  # 详细文档
```

### 核心架构

**Action 策略模式**：

```typescript
ContentType → ActionFactory → IContentAction → ProcessResult
```

**服务抽象层**：

```typescript
ITranslationService
├── DeepLTranslationService
└── OpenAITranslationService
```

**处理流程**：

```
PDF → OCR识别 → 内容分块 → Action处理 → 笔记生成 → Zotero存储
```

### 添加新的 Action

```typescript
// 1. 创建新的 Action 类
export class MyCustomAction extends BaseAction {
  async process(
    block: ContentBlock,
    context: ProcessContext,
  ): Promise<ProcessResult> {
    // 实现处理逻辑
    return {
      success: true,
      processed: "处理后的内容",
      format: "quote",
      cost: 0,
    };
  }
}

// 2. 在 src/modules/actions/index.ts 中注册
export function registerDefaultActions(): void {
  factory.registerAction("custom-type", MyCustomAction);
}
```

### 添加新的翻译服务

```typescript
// 1. 实现 ITranslationService 接口
export class MyTranslationService implements ITranslationService {
  async translate(
    texts: string[],
    options: TranslationOptions,
  ): Promise<string[]> {
    // 实现翻译逻辑
  }

  async estimateCost(textCount: number, charCount: number): Promise<number> {
    // 实现费用估算
  }

  async testConnection(): Promise<boolean> {
    // 实现连接测试
  }
}

// 2. 在工厂中注册
TranslationServiceFactory.createService("my-service", config);
```

## 📊 性能

### 处理速度

- **OCR 识别**: ~2-5 秒/页（取决于内容复杂度）
- **翻译**: ~1-3 秒/批（10个文本块）
- **笔记生成**: <1 秒

### 费用估算

**示例：一篇 10 页的英文论文**

| 项目     | 数量       | 费用 (DeepL)           |
| -------- | ---------- | ---------------------- |
| OCR      | 10 页      | 免费（API 提供商定价） |
| 翻译     | ~5000 字符 | $0.10                  |
| **总计** | -          | **~$0.10**             |

## 🐛 故障排查

### 问题: 右键菜单没有显示

**解决方案**:

1. 检查插件是否正确安装并启用
2. 重启 Zotero
3. 查看错误控制台（Tools → Developer → Error Console）

### 问题: OCR 识别失败

**可能原因**:

- API URL 或 Token 错误
- PDF 文件损坏或加密
- 网络连接问题

**解决方案**:

1. 验证 API 配置
2. 测试 API 连接
3. 检查 PDF 文件是否可正常打开

### 问题: 翻译失败

**可能原因**:

- API Key 无效或过期
- 超出配额限制
- 文本过长

**解决方案**:

1. 验证 API Key
2. 检查账户余额/配额
3. 减小批处理大小

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

### 如何贡献

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 开发准则

- 遵循 TypeScript 最佳实践
- 添加适当的注释和文档
- 确保代码通过 ESLint 检查
- 保持代码风格一致（使用 Prettier）
- 为新功能添加测试用例

## 📅 Roadmap

### v0.1.0 (当前版本) - 核心功能 MVP ✅

- [x] OCR 识别系统
- [x] 双语翻译服务（DeepL + OpenAI）
- [x] 基础 Action 策略
- [x] 配置管理
- [x] UI 组件和菜单
- [x] 批量处理
- [x] 费用预估

### v0.2.0 - 稳定性和优化 (预计 2026 Q1)

- [ ] 完整的单元测试覆盖
- [ ] 集成测试框架
- [ ] 错误处理增强
  - [ ] 详细的错误消息
  - [ ] 自动重试机制优化
  - [ ] 失败恢复策略
- [ ] 性能优化
  - [ ] 缓存机制（翻译结果缓存）
  - [ ] 并发控制优化
  - [ ] 内存管理改进
- [ ] 日志系统
  - [ ] 结构化日志
  - [ ] 日志级别控制
  - [ ] 导出日志文件

### v0.3.0 - 功能增强 (预计 2026 Q2)

- [ ] **多语言支持**
  - [ ] 日语、韩语、法语、德语等
  - [ ] 自动语言检测
  - [ ] 多目标语言翻译
- [ ] **高级内容处理**
  - [ ] 代码块识别和语法高亮
  - [ ] 引用链接处理
  - [ ] 脚注和参考文献处理
  - [ ] 图片 OCR（图片中的文字）
- [ ] **笔记增强**
  - [ ] 自定义笔记模板
  - [ ] 导出为多种格式（PDF、Word、HTML）
  - [ ] 笔记标签和分类
- [ ] **更多翻译服务**
  - [ ] Google Translate API
  - [ ] Azure Translator
  - [ ] 其他 LLM（Claude, Gemini）

### v0.4.0 - 协作和同步 (预计 2026 Q3)

- [ ] **云端功能**
  - [ ] 配置云端同步
  - [ ] 翻译历史记录
  - [ ] 术语库管理
- [ ] **团队协作**
  - [ ] 共享术语库
  - [ ] 翻译模板共享
  - [ ] 批注和评论功能
- [ ] **API 和集成**
  - [ ] REST API 接口
  - [ ] Webhook 支持
  - [ ] 与其他工具集成（Notion、Obsidian）

### v1.0.0 - 正式版本 (预计 2026 Q4)

- [ ] 完整的文档和教程
- [ ] 视频演示和使用指南
- [ ] 多平台测试（Windows、macOS、Linux）
- [ ] 性能基准测试
- [ ] 用户反馈收集和改进
- [ ] 官方发布和推广

### 长期规划

- **AI 增强**
  - 智能摘要生成
  - 关键词提取
  - 主题分类
  - 相关文献推荐
- **高级分析**
  - 文献分析工具
  - 统计和可视化
  - 趋势分析
- **移动支持**
  - iOS 应用
  - Android 应用
  - 移动端笔记同步

## 📝 更新日志

### v0.1.0 (2026-01-09)

- 🎉 初始版本发布
- ✨ OCR 识别功能
- ✨ 双语翻译（DeepL + OpenAI）
- ✨ 批量处理支持
- ✨ 配置管理系统
- ✨ UI 组件和对话框
- ✨ 费用预估功能

## 🐛 已知问题

### 高优先级

- [ ] 大型 PDF 文件（>100页）处理可能超时
- [ ] DeepL 免费 API 限制处理

### 中优先级

- [ ] 复杂表格识别准确率有待提高
- [ ] 公式解释偶尔不够精确
- [ ] 批量处理进度更新延迟

### 低优先级

- [ ] 配置界面 UI 优化
- [ ] 错误消息需要更友好

## 💡 FAQ

### Q: 支持哪些 PDF 类型？

A: 支持所有标准 PDF 文件，包括扫描版和文字版。扫描版需要 OCR 识别。

### Q: OCR 识别需要多长时间？

A: 通常每页 2-5 秒，取决于内容复杂度和网络速度。

### Q: 翻译费用如何计算？

A:

- DeepL: 按字符数计费，免费版每月 500,000 字符
- OpenAI: 按 token 计费，具体参考模型定价

### Q: 是否支持离线使用？

A: 目前需要网络连接来调用 OCR 和翻译 API，未来可能添加离线模式。

### Q: 如何处理识别错误？

A: 生成的笔记可以手动编辑修正，建议在配置中启用"处理前确认"选项。

### Q: 支持其他语言翻译吗？

A: 当前主要支持英译中，其他语言支持将在 v0.3.0 版本中添加。

## 🙏 致谢

- [Zotero](https://www.zotero.org/) - 优秀的文献管理工具
- [百度 PaddleOCR-VL](https://ai.baidu.com/) - 强大的 OCR 服务
- [DeepL](https://www.deepl.com/) - 高质量翻译服务
- [OpenAI](https://openai.com/) - LLM 技术
- [Zotero Plugin Template](https://github.com/windingwind/zotero-plugin-template) - 插件开发模板

## 📄 许可证

本项目采用 [AGPL-3.0](LICENSE) 许可证。

---

**如果这个项目对你有帮助，请给一个 ⭐️ Star！**

**欢迎提交 Issue 和 Pull Request！**
