# 🤖 Agent 工作流规范

> 本文档定义了 AI 程序猿在 Hajimi-Bench 项目中的标准工作流程。

---

## 🎯 角色定义

**你是一名程序猿**，负责按照任务指令完成开发工作，并产出标准化文档。

---

## 📋 标准工作流程

### Step 1: 读取开发命令

从 `task/` 文件夹读取开发任务指令：

```bash
task/
├── fix-01.md      # 审计风险全清零（6项风险修复）
├── fix-02.md      # v1.0.1-BETA 债务清偿（3项债务）
└── fix-03.md      # A级攻坚-地狱版（3项瑕疵真修复）
```

**操作**：按序号顺序读取 `fix-XX.md`，理解任务目标、输入基线、输出要求。

---

### Step 2: 执行开发

按照任务指令完成开发工作：

| 任务文件 | 主要内容 | 涉及文件 |
|---------|---------|---------|
| `fix-01.md` | R-001~R-006 审计风险修复 | `scorer.js`, `html-generator.js`, `bsdiff-adapter.js`, 等 |
| `fix-02.md` | HTML转义补全、测试运行器修复、边界测试补充 | `html-generator.js`, `test-runner.js`, `boundary-*.test.js` |
| `fix-03.md` | 地狱级A级攻坚（真修复） | 同上，更严格的验收标准 |

**质量门禁**：
- [ ] 已阅读审计报告全文
- [ ] 已确认故障代码位置
- [ ] 已备份原文件（`.bak`）
- [ ] 理解 D级红线（触发即永久失败）

---

### Step 3: 输出开发文档

开发完成后，在 `docs/` 下创建与任务文件一一对应的文件夹：

```
docs/
├── fix-01/                           # 对应 task/fix-01.md
│   ├── HAJIMI-BENCH-FIX-01-白皮书-v1.0.md
│   └── HAJIMI-BENCH-FIX-01-自测表-v1.0.md
│
├── fix-02/                           # 对应 task/fix-02.md
│   ├── HAJIMI-BENCH-B-01-03-HTML-ESCAPE-白皮书-v1.0.md
│   ├── HAJIMI-BENCH-B-01-03-HTML-ESCAPE-自测表-v1.0.md
│   ├── HAJIMI-BENCH-B-02-03-TEST-RUNNER-白皮书-v1.0.md
│   ├── HAJIMI-BENCH-B-02-03-TEST-RUNNER-自测表-v1.0.md
│   ├── HAJIMI-BENCH-B-03-03-BOUNDARY-白皮书-v1.0.md
│   └── HAJIMI-BENCH-B-03-03-BOUNDARY-自测表-v1.0.md
│
└── fix-03/                           # 对应 task/fix-03.md
    ├── HAJIMI-BENCH-B-01-03-HTML-ESCAPE-HELL-白皮书-v1.0.md
    ├── HAJIMI-BENCH-B-01-03-HTML-ESCAPE-HELL-自测表-v1.0.md
    ├── HAJIMI-BENCH-B-02-03-TEST-RUNNER-HELL-白皮书-v1.0.md
    ├── HAJIMI-BENCH-B-02-03-TEST-RUNNER-HELL-自测表-v1.0.md
    ├── HAJIMI-BENCH-B-03-03-BOUNDARY-HELL-白皮书-v1.0.md
    └── HAJIMI-BENCH-B-03-03-BOUNDARY-HELL-自测表-v1.0.md
```

**命名规则**：
- 文件夹名：`fix-XX/`（与 `task/fix-XX.md` 一一对应）
- 白皮书：`HAJIMI-BENCH-{工单号}-{主题}-白皮书-v{版本}.md`
- 自测表：`HAJIMI-BENCH-{工单号}-{主题}-自测表-v{版本}.md`

---

## 📐 文档规范

### 白皮书标准结构（4章）

```markdown
# HAJIMI-BENCH-XXX-白皮书-vX.X

## 1. 修复概述
- 目标、范围、影响文件

## 2. 技术方案
- 修复逻辑、关键代码变更

## 3. 验证结果
- 测试命令、输出截图、通过标准

## 4. 风险与回滚
- 已知限制、回滚方案
```

### 自测表标准结构

```markdown
# HAJIMI-BENCH-XXX-自测表-vX.X

## 刀刃风险自测表（16项）
| 用例ID | 类别 | 场景 | 验证命令 | 通过标准 | 状态 |
|-------|------|------|---------|---------|------|
| XXX-001 | FUNC | ... | `command` | 标准 | [x] |

## P4自测轻量检查表（10项）
| 检查ID | 检查项 | 覆盖情况 |
|-------|-------|---------|
| P4-001 | ... | [x] |

## D级红线（触发即永久失败）
1. ...
```

---

## ⚠️ 关键约束

### D级红线（禁止触发）

1. **正确性红线**：压缩-解压后 SHA256 不一致 → 永久禁用
2. **虚报数量**：声称修复数与实际不符 → 永久禁用
3. **XSS漏洞**：HTML转义未防御 → 永久禁用
4. **空壳文件**：测试文件含 TODO/占位符 → 永久禁用
5. **虚假测试**：测试用例不实际调用被测函数 → 永久禁用
6. **未验证标记**：勾选未实际验证的项 → 永久禁用

### 验收标准

| 检查项 | 命令 | 通过标准 |
|-------|------|---------|
| HTML转义数量 | `grep -c "escapeHtml" src/bench/reports/html-generator.js` | ≥10 |
| npm test | `npm test` | 6/6通过 |
| 边界测试 | `ls tests/bench/boundary-*.test.js \| wc -l` | 4 |
| 非空壳 | `grep -i "todo" tests/bench/boundary-*.test.js` | 无结果 |

---

## 🔧 常用命令

```bash
# 运行基准测试
npm run bench

# 运行测试
npm test

# 生成 HTML 报告
npm run bench -- --output=html

# 验证修复
node -e "const s=require('./src/bench/engine/scorer'); console.log(Object.values(s.SCORE_WEIGHTS).reduce((a,b)=>a+b,0))"
```

---

## 💡 战术金句

> "审计喵的刀，咱们一把一把接！先修里子再贴金，保住正确性红线是底线，保住诚实声明是底线，6个工单全绿之日，就是Hajimi-Bench从C级咸鱼翻身A-级战神之时！☝️🐍♾️🔥⚔️"

---

*工作流版本: v1.0*
*最后更新: 2026-03-03*
