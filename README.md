# ⚔️ Hajimi-Bench 算法角斗场

[![Version](https://img.shields.io/badge/version-2.6.6-blue.svg)](./package.json)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)](https://nodejs.org/)
[![Rating](https://img.shields.io/badge/rating-A--%20%E7%BA%A7-success.svg)](./docs/HAJIMI-BENCH-v1.0.1-BETA-RELEASE.md)

> 压缩算法性能对比工具 - 让算法在角斗场中一决高下！

Hajimi-Bench 是一个专业的差分压缩算法基准测试平台，支持多种算法在真实场景数据集上的全面对比评估。

## ✨ 特性

- 🏆 **5维度评分系统**：压缩率(30%) + 速度(20%) + 内存(20%) + 正确性(30%) + 上下文加分
- 🔒 **正确性红线**：SHA256 完整性校验，不正确直接判 0 分
- 📊 **可视化报告**：生成美观的 HTML 报告，包含排行榜和性能图表
- 🧪 **多数据集支持**：AI 对话、代码演进、文档版本、极端边界等场景
- 🔌 **适配器架构**：轻松扩展新算法，统一接口规范

## 🚀 快速开始

### 安装

```bash
# 克隆仓库
git clone https://github.com/Cognitive-Architect/hajimi-code-cli.git
cd hajimi-code-cli

# 安装依赖（Node.js >= 16.0.0）
npm install
```

### 运行基准测试

```bash
# 运行默认测试（所有算法，AI对话数据集）
npm run bench

# 指定算法和数据集
npm run bench -- --algorithms=hajimi,zstd --dataset=code-evolution

# 生成 HTML 报告
npm run bench -- --output=html

# 查看帮助
npm run bench -- --help
```

### 运行测试

```bash
npm test
```

## 📁 项目结构

```
hajimi-bench/
├── src/
│   ├── bench/
│   │   ├── adapters/          # 算法适配器
│   │   │   ├── hajimi-adapter.js    # Hajimi-Diff (Patience Diff)
│   │   │   ├── zstd-adapter.js      # Zstd 压缩
│   │   │   ├── xdelta3-adapter.js   # Xdelta3 差分
│   │   │   └── bsdiff-adapter.js    # BSDiff 二进制差分
│   │   ├── engine/            # 核心引擎
│   │   │   ├── scorer.js      # 5维度评分系统
│   │   │   └── ranker.js      # 排行榜生成
│   │   ├── cli/
│   │   │   └── bench.js       # CLI 入口
│   │   └── reports/
│   │       └── html-generator.js  # HTML 报告生成
│   ├── diff/
│   │   └── patience-diff.js   # Patience Diff 算法实现
│   └── format/
│       └── hctx-reader.js     # HCTX 格式读取
├── datasets/                  # 测试数据集
│   ├── ai-chat-contexts/      # AI对话上下文场景
│   ├── code-evolution/        # 代码演进场景
│   ├── doc-versions/          # 文档版本场景
│   └── extreme-boundary/      # 极端边界场景
├── tests/                     # 测试用例
├── scripts/                   # 工具脚本
├── reports/                   # 生成的报告
└── docs/                      # 文档
```

## 🏅 参赛算法

| 算法 | 类型 | 特点 | 外部依赖 |
|------|------|------|----------|
| **Hajimi-Diff** | 语义差分 | Patience Diff 算法，适合代码/文本 | 无 |
| **Zstd** | 通用压缩 | Facebook 的高性能压缩库 | zstd CLI |
| **Xdelta3** | 二进制差分 | 高效的二进制差分算法 | xdelta3 CLI |
| **BSDiff** | 二进制差分 | 经典的二进制补丁算法 | bsdiff CLI |

## 📊 评分维度

| 维度 | 权重 | 说明 |
|------|------|------|
| **压缩率** | 30% | `1 - (delta_size / target_size)`，60%压缩率为满分 |
| **压缩速度** | 20% | MB/s，100MB/s = 100分 |
| **内存效率** | 20% | 峰值内存/原始大小，1x = 100分 |
| **正确性** | 30% | SHA256 一致性，**必须 100%**，否则直接 0 分 |
| **上下文加分** | 10% | AI 场景下语义感知算法额外加分 |

## 📈 数据集

### AI 对话上下文 (`ai-chat`)
模拟多轮对话的增量更新场景，适合测试算法在对话上下文压缩中的表现。

### 代码演进 (`code-evolution`)
模拟代码库的版本迭代，测试算法对代码变更的压缩效率。

### 文档版本 (`doc-versions`)
模拟文档的版本更新，测试算法对结构化文本的压缩能力。

### 极端边界 (`extreme-boundary`)
测试空数据、大文件、二进制、随机数据等边界情况。

## 🛠️ 开发

### 添加新算法

1. 在 `src/bench/adapters/` 创建适配器文件
2. 实现统一接口：`getName()`, `getVersion()`, `compress()`, `decompress()`
3. 在 `src/bench/cli/bench.js` 的 `ALGORITHMS` 对象中注册

```javascript
class MyAdapter {
  getName() { return 'my-algo'; }
  getVersion() { return '1.0.0'; }
  async compress(base, target) { /* ... */ }
  async decompress(base, delta) { /* ... */ }
}
```

### 添加新数据集

1. 在 `datasets/` 创建新目录
2. 创建 `dataset-meta.json` 和 `samples.json`
3. 在 `src/bench/cli/bench.js` 的 `DATASETS` 对象中注册

## 📋 更新日志

### v1.0.1-BETA (2026-02-28) - A-级

- ✅ **B-01/03**: HTML 转义补全，XSS 风险消除
- ✅ **B-02/03**: npm test 运行器修复，使用 spawn 替代 execSync
- ✅ **B-03/03**: 边界测试补充（空数据、大文件、二进制、随机数据）

查看完整 [发布说明](./docs/HAJIMI-BENCH-v1.0.1-BETA-RELEASE.md)

## 🔍 技术审计

项目经过全面技术审计，主要修复了以下关键问题：

- **R-001**: bsdiff fallback 算法正确性修复
- **R-002**: 评分权重总和修正为 1.0
- **R-003**: HTML 报告 XSS 防护
- **R-006**: delta 膨胀检测与退化处理

查看完整 [审计报告](./docs/AUDIT-HAJIMI-BENCH-REPORT.md)

## 🤝 贡献

欢迎提交 Issue 和 PR！

## 📄 许可证

Apache License 2.0 © Hajimi Team

---

<p align="center">
  <sub>Built with ❤️ by Hajimi Team</sub>
</p>
