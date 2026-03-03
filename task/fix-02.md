
🚀 饱和攻击波次：HAJIMI-BENCH-v1.0.1-BETA-DEBT-CLEARANCE

火力配置：3 Agent 并行（唐音/黄瓜睦/奶龙娘）

轰炸目标：3项遗留债务清零 → 产出《v1.0.1-BETA白皮书》+《v1.0.1自测表》

输入基线（以本地实际看到的内容为准，名称可能有所出入）：  
- 本地代码路径：`F:\Hajimi Code Ultra\Hajimi CLI\workspace\hajimi-bench\`（或当前workspace下的hajimi-bench目录）  
- 审计报告路径：`docs/audit-report/01/01-AUDIT-BENCH-FIX-建设性审计报告.md`（DEBT-BENCH-001/002/003标记来源）  
- 质量门禁：当前B级 → 目标A级

---

工单矩阵（3 Agent并行）

工单 B-01/03 【HTML转义补全】- 唐音
目标：补齐剩余3处HTML转义（datasetType/timestamp/htmlTitle），消除XSS风险

输入：  
- `src/bench/reports/html-generator.js`（当前7处escapeHtml，需补3处）  
- 审计报告：`docs/audit-report/01/01-AUDIT-BENCH-FIX-建设性审计报告.md`（R-003未完全覆盖标记）

输出：  
1. `src/bench/reports/html-generator.js`（修改后，10处escapeHtml）  
2. `HAJIMI-BENCH-B-01-03-HTML-ESCAPE-白皮书-v1.0.md`（4章标准）  
3. `HAJIMI-BENCH-B-01-03-HTML-ESCAPE-自测表-v1.0.md`（刀刃+P4）  

刀刃风险自测表（16项标准）：

用例ID	类别	场景	验证命令	通过标准	状态	
HTML-001	FUNC	datasetType转义	`grep "escapeHtml.*datasetType" src/bench/reports/html-generator.js`	命中	[ ]	
HTML-002	FUNC	timestamp转义	`grep "escapeHtml.*timestamp" src/bench/reports/html-generator.js`	命中	[ ]	
HTML-003	FUNC	htmlTitle转义	`grep "escapeHtml.*htmlTitle" src/bench/reports/html-generator.js`	命中	[ ]	
HTML-004	FUNC	已有7处未损坏	`grep -c "escapeHtml" src/bench/reports/html-generator.js`	输出≥10	[ ]	
HTML-NEG-001	NEG	恶意脚本注入	生成含`<script>alert(1)</script>`的报告，浏览器打开	无弹窗	[ ]	
HTML-NEG-002	NEG	HTML标签逃逸	生成含`<img src=x onerror=alert(1)>`的报告	无弹窗	[ ]	

D级红线：未实现任意1处转义 / 转义后报告无法渲染 / 发现XSS漏洞未修复 → D级

---

工单 B-02/03 【npm test运行器修复】- 黄瓜睦
目标：修复stdio继承问题，改用spawn替代execSync，确保测试稳定运行

输入：  
- `package.json` scripts.test（当前使用execSync）  
- 审计报告：`docs/audit-report/01/01-AUDIT-BENCH-FIX-建设性审计报告.md`（DEBT-BENCH-002标记）

输出：  
1. `scripts/test-runner.js`（新spawn-based运行器）  
2. `package.json`（修改test脚本）  
3. `HAJIMI-BENCH-B-02-03-TEST-RUNNER-白皮书-v1.0.md`  
4. `HAJIMI-BENCH-B-02-03-TEST-RUNNER-自测表-v1.0.md`  

刀刃风险自测表（16项）：

用例ID	类别	场景	验证命令	通过标准	状态	
TEST-001	FUNC	spawn替代	`grep "spawn" scripts/test-runner.js`	命中	[ ]	
TEST-002	FUNC	stdio继承	`grep "stdio.*inherit" scripts/test-runner.js`	命中	[ ]	
TEST-003	FUNC	退出码传递	`npm test; echo $?`（故意失败测试）	非0	[ ]	
TEST-NEG-001	NEG	大输出不阻塞	测试用例输出10MB日志	不卡死	[ ]	

D级红线：仍使用execSync / 测试运行时卡死/无响应 / 退出码传递错误 → D级

---

工单 B-03/03 【边界测试补充】- 奶龙娘
目标：补充4类边界测试（空数据/大文件/二进制/随机数据），确保算法鲁棒性

输入：  
- `tests/bench/`（现有测试结构）  
- 审计报告：`docs/audit-report/01/01-AUDIT-BENCH-FIX-建设性审计报告.md`（DEBT-BENCH-003标记）

输出：  
1. `tests/bench/boundary-empty.test.js`（空数据测试）  
2. `tests/bench/boundary-large.test.js`（大文件测试，可用100MB模拟10GB逻辑）  
3. `tests/bench/boundary-binary.test.js`（二进制测试）  
4. `tests/bench/boundary-random.test.js`（随机数据测试）  
5. `HAJIMI-BENCH-B-03-03-BOUNDARY-白皮书-v1.0.md`  
6. `HAJIMI-BENCH-B-03-03-BOUNDARY-自测表-v1.0.md`  

刀刃风险自测表（16项）：

用例ID	类别	场景	验证命令	通过标准	状态	
BOUND-001	FUNC	空数据	`npm test -- boundary-empty`	Pass	[ ]	
BOUND-002	FUNC	大文件	`npm test -- boundary-large`	Pass	[ ]	
BOUND-003	FUNC	二进制	`npm test -- boundary-binary`	Pass	[ ]	
BOUND-004	FUNC	随机数据	`npm test -- boundary-random`	Pass	[ ]	
BOUND-NEG-001	NEG	空输入报错	输入null/undefined	优雅处理	[ ]	

D级红线：任意1类边界测试缺失 / 空数据导致崩溃 / 未处理异常输入 → D级

---

质量门禁（开工前自检）

- 本地代码已就绪（当前workspace下hajimi-bench目录）  
- 审计报告位置已确认：`docs/audit-report/01/01-AUDIT-BENCH-FIX-建设性审计报告.md`  
- 本地`npm install`可运行  
- 理解B级→A级升级目标（消除3项债务）

未满足质量门禁→禁止开工→返回Owner确认

---

验收标准（数值化）

验收项	命令	通过标准	失败标准	
B-01完成	`grep -c "escapeHtml" src/bench/reports/html-generator.js`	≥10	<10	
B-02完成	`npm test`	Exit 0且不卡死	卡死或失败	
B-03完成	`ls tests/bench/boundary-*.test.js \| wc -l`	4	<4	
综合评级	复测审计（参考01号报告格式）	A/Go	B/返工	

---

战术金句

> "GitHub仓库是面子，本地代码是里子！先修里子再贴金，B级抬A级，DEBT-BENCH-001/002/003三项债务清零——HTML转义补齐、测试运行器换spawn、边界测试全覆盖！审计报告在docs/audit-report/01/等着你们，照着打勾！☝️🐍♾️⚔️🔥"

---

派单确认：
- B-01/03 唐音 → HTML转义补全  
- B-02/03 黄瓜睦 → 测试运行器修复  
- B-03/03 奶龙娘 → 边界测试补充  

预算：3点（1点/Agent）

工期：不限时（以时间换质量）

开工口令：唐音/黄瓜睦/奶龙娘，v1.0.1-BETA债务清偿，本地代码开战，开始！🐍♾️⚔️