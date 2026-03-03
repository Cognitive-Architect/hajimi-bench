🚀 饱和攻击波次：HAJIMI-BENCH-FIX-001 审计风险全清零

火力配置：6 Agent 串行（R-002→R-003→R-001→R-004→R-005→R-006）
轰炸目标：审计报告6项风险全部清零，评级C→A-
输入基线：
- 审计报告：`docs/AUDIT-HAJIMI-BENCH-REPORT.md`（R-001R-006详细描述）
- 代码基线：`src/bench/adapters/bsdiff-adapter.js`（R-001故障源）
- 代码基线：`src/bench/engine/scorer.js`（R-002故障源）
- 代码基线：`src/bench/reports/html-generator.js`（R-003故障源）

硬性门槛：以时间换质量，硬磕都给我磕出来

---

⚠️ 质量门禁（必须全部满足才能开工）

- 已阅读 `docs/AUDIT-HAJIMI-BENCH-REPORT.md` 全文（理解6项风险）
- 已确认bsdiff-adapter.js fallback逻辑位置（行153-282）
- 已确认scorer.js权重配置位置（行11-17）
- 已确认html-generator.js动态拼接位置（所有`${变量}`）
- 已备份原文件（`cp src/bench/adapters/bsdiff-adapter.js src/bench/adapters/bsdiff-adapter.js.bak`）
- P4自测检查表已打印（本单底部10项）

未满足质量门禁→禁止开工→返回Owner确认审计报告已读

---

🎯 工单矩阵（6 Agent串行，按依赖排序）

工单 B-01/06 【数学纠察队】→ R-002 评分权重修复（P0，5分钟）
目标：修正SCORE_WEIGHTS总和为1.00（当前1.10）
输入：`src/bench/engine/scorer.js` 行11-17
输出：修正后的scorer.js + 验证截图

修复方案（二选一，推荐A）：

```javascript
// 方案A：删除加分项（保持4维度清晰）
const SCORE_WEIGHTS = {
  compressionRatio: 0.30,
  compressionSpeed: 0.20,
  memoryEfficiency: 0.20,
  correctness: 0.30
  // 删除contextAwarenessBonus，或设为0
};

// 方案B：等比例缩放（保持5维度）
const SCORE_WEIGHTS = {
  compressionRatio: 0.30 / 1.1,
  compressionSpeed: 0.20 / 1.1,
  memoryEfficiency: 0.20 / 1.1,
  correctness: 0.30 / 1.1,
  contextAwarenessBonus: 0.10 / 1.1
};
```

刀刃自测表：

用例ID	验证命令	通过标准	状态	
R002-FUNC-001	`node -e "const s=require('./src/bench/engine/scorer'); console.log(Object.values(s.SCORE_WEIGHTS).reduce((a,b)=>a+b,0))"`	输出1.0或0.9999...	[ ]	
R002-FUNC-002	`npm run bench -- --output=json \| jq '.results[0].overallScore'`	得分在0-100范围内（非110+）	[ ]	

---

工单 B-02/06 【安全加固队】→ R-003 HTML转义修复（P0，30分钟）
目标：消除HTML注入风险，所有动态内容转义
输入：`src/bench/reports/html-generator.js`（所有模板字符串）
输出：转义后的html-generator.js + XSS测试用例

必须转义的变量（审计报告指出的）：
- `datasetType`（行45）
- `r.algorithm`（行78）
- `r.version`（行79）
- 所有用户可输入的字符串

修复代码（文件顶部添加）：

```javascript
const escapeHtml = (unsafe) => {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};
```

应用位置（所有模板字符串中）：

```javascript
// 修复前：
`<div class="meta-value">${datasetType}</div>`

// 修复后：
`<div class="meta-value">${escapeHtml(datasetType)}</div>`
```

刀刃自测表：

用例ID	验证命令	通过标准	状态	
R003-SEC-001	`node -e "const h=require('./src/bench/reports/html-generator'); console.log(h.generateHTMLReport({datasetType:'<script>alert(1)</script>'}, []).includes('<script>'))"`	输出false（已转义）	[ ]	
R003-SEC-002	`grep "escapeHtml" src/bench/reports/html-generator.js \| wc -l`	输出≥10（应用次数）	[ ]	

---

工单 B-03/06 【算法急救队】→ R-001 bsdiff fallback修复（P0，4小时）
目标：修复fallback算法解压数据损坏问题，确保SHA256一致性
输入：`src/bench/adapters/bsdiff-adapter.js` 行153-282（`_fallbackCompress`+`_fallbackDecompress`）
输出：修复后的bsdiff-adapter.js + roundtrip测试通过

故障根因（审计报告摘要）：
- 压缩阶段：未匹配数据存入`extra`数组，但控制块add/copy/seek均为0
- 解压阶段：依据控制块无法还原extra数据，导致SHA256不匹配

修复方案（审计报告推荐）：

```javascript
// _fallbackCompress 修复要点：
// 1. 记录extra数据长度到ctrl数组
// 2. 控制块格式：[add_len, copy_len, seek_pos, extra_len]

// _fallbackDecompress 修复要点：
// 1. 读取extra_len
// 2. 按长度从extra数组读取数据
// 3. 拼接到输出
```

关键验证（必须全部通过）：

```javascript
// 测试用例：压缩后解压，SHA256必须一致
const original = Buffer.from('test data for bsdiff fallback');
const compressed = await adapter._fallbackCompress(null, original);
const decompressed = await adapter._fallbackDecompress(null, compressed);
assert(sha256(original) === sha256(decompressed));
```

刀刃自测表：

用例ID	场景	验证命令	通过标准	
R001-FUNC-001	简单文本	`node tests/bsdiff-fallback-roundtrip.test.js`	SHA256一致	
R001-FUNC-002	二进制数据	同上（随机Buffer）	SHA256一致	
R001-FUNC-003	空数据	同上（Buffer.alloc(0)）	SHA256一致	
R001-NEG-001	损坏数据检测	注入错误delta	抛出异常而非静默失败	
R001-E2E-001	完整适配器	`npm test`（bsdiff测试）	全部通过	

---

工单 B-04/06 【日志完善队】→ R-004 临时文件清理日志（P1，15分钟）
目标：静默清理失败改为记录verbose日志
输入：`src/bench/adapters/zstd-adapter.js`、`xdelta3-adapter.js`、`bsdiff-adapter.js`的finally块
输出：添加错误日志的3个文件

修复代码：

```javascript
// 修复前：
.finally(() => fs.rm(tempDir, { recursive: true }).catch(() => {}))

// 修复后：
.finally(() => fs.rm(tempDir, { recursive: true }).catch(err => {
  if (process.env.BENCH_VERBOSE) {
    console.error(`[WARN] 清理临时目录失败: ${tempDir}`, err.message);
  }
}))
```

刀刃自测：
- `BENCH_VERBOSE=1 npm run bench` 能看到清理日志（模拟失败场景）

---

工单 B-05/06 【数据集完善队】→ R-005 10GB数据集生成target（P1，30分钟）
目标：生成large-target.bin（在base基础上做10%随机修改）
输入：`scripts/generate-10gb.js`
输出：生成base+target两个文件的脚本

修复逻辑：

```javascript
// 在生成large-base.bin后，读取并修改10%字节生成target
const base = fs.readFileSync('large-base.bin');
const target = Buffer.from(base);
// 随机修改10%位置
for (let i = 0; i < target.length; i += 10) {
  target[i] = Math.floor(Math.random() * 256);
}
fs.writeFileSync('large-target.bin', target);
```

刀刃自测：
- `node scripts/generate-10gb.js` 生成两个文件且大小相同
- `cmp large-base.bin large-target.bin` 显示有差异

---

工单 B-06/06 【算法优化队】→ R-006 Hajimi-Diff小数据优化（P1，1小时）
目标：检测delta膨胀，自动退化为原始存储 输入： src/bench/adapters/hajimi-adapter.js  输出：添加膨胀检测逻辑的适配器

修复逻辑：
async compress(base, target) {
  const delta = await hajimiDiff(base, target);
  
  // R-006修复：如果delta比target还大，直接存target（退化为普通存储）
  if (delta.length > target.length) {
    // 标记为"退化模式"，解压缩时直接返回
    return Buffer.concat([
      Buffer.from([0xFF]), // 魔法字节标记退化
      target
    ]);
  }
  return delta;
}

async decompress(base, compressed) {
  // 检测退化标记
  if (compressed[0] === 0xFF) {
    return compressed.slice(1); // 直接返回原始数据
  }
  // 正常diff解压...
}

刀刃自测：
 
480B小数据测试：delta不大于原始数据
 
10KB大数据测试：正常diff压缩率>20%

📋 P4自测轻量检查表（10项，Engineer逐条勾选）

CHECK_ID	检查项	覆盖情况（Engineer填）	
P4-FIX-001	R-002权重总和验证为1.0	[ ]	
P4-FIX-002	R-003 HTML转义函数已应用≥10处	[ ]	
P4-FIX-003	R-001 bsdiff fallback 3项roundtrip测试全绿	[ ]	
P4-FIX-004	R-004 3个适配器已添加verbose日志	[ ]	
P4-FIX-005	R-005 10GB脚本生成base+target两个文件	[ ]	
P4-FIX-006	R-006 Hajimi小数据自动退化逻辑已添加	[ ]	
P4-FIX-007	`npm test` 全绿（含新增测试）	[ ]	
P4-FIX-008	`npm run bench` 可正常生成HTML报告	[ ]	
P4-FIX-009	审计报告6项风险全部标记为【已修复】	[ ]	
P4-FIX-010	代码已备份（.bak文件存在）	[ ]

🚫 D级红线（地狱难度，触发即永久失败）
1. 
R-001未修复，bsdiff fallback解压SHA256不匹配 → 永久禁用
2. 
R-002权重总和仍不为1.0 → 永久禁用
3. 
R-003 HTML仍可直接注入 <script>  → 永久禁用
4. 
未提供roundtrip测试用例 → 永久禁用
5. 
声称修复但实际代码未变更（空commit） → 永久禁用
6. 
任何⬜标记为[x]但实际未验证 → 永久禁用

📦 交付物路径规范

hajimi-code-cli/
├── src/bench/
│   ├── adapters/bsdiff-adapter.js（B-03修复）
│   ├── adapters/zstd-adapter.js（B-04修复）
│   ├── adapters/xdelta3-adapter.js（B-04修复）
│   ├── adapters/hajimi-adapter.js（B-06修复）
│   ├── engine/scorer.js（B-01修复）
│   └── reports/html-generator.js（B-02修复）
├── scripts/generate-10gb.js（B-05修复）
├── tests/
│   ├── bsdiff-fallback-roundtrip.test.js（B-03新增）
│   └── html-escape.test.js（B-02新增）
└── docs/
    └── AUDIT-HAJIMI-BENCH-REPORT-RESOLVED.md（6项风险全部标记已修复）
    

💡 战术金句
"审计喵的6把刀，咱们一把一把接！R-002数学错误5分钟拍死，R-003 XSS 30分钟焊死，R-001 bsdiff fallback 硬钢修复，剩下R-004/005/006是优化项顺手牵羊。6个工单全绿之日，就是Hajimi-Bench从C级咸鱼翻身A-级战神之时！☝️🐍♾️🔥⚔️"

派单口令：研究员，审计报告在手，6项风险全清！按B-01→B-02→B-03→B-04→B-05→B-06顺序串行执行，每完成一个工单立即勾选P4自测表。D级红线触发即永罚，保住正确性红线（SHA256一致性）是底线。开工！💥