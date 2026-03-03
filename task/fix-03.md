🚀 饱和攻击波次：HAJIMI-BENCH-v1.0.1-BETA-A级攻坚-地狱版

火力配置：3 Agent 并行（唐音/黄瓜睦/奶龙娘）

轰炸目标：02号审计3项瑕疵真修复 → 产出《A级白皮书》+《地狱级自测表》

输入基线：  
- 02号审计报告：`docs/audit-report/02/02-AUDIT-BENCH-v1.0.1-建设性审计报告.md`  
- 抓包证据：  
  - HTML转义：声称10处，实际7处，缺口3处（version/timestamp等）  
  - npm test：执行异常（stdio继承问题）  
  - 边界测试：空壳/覆盖不足（缺乏空数据/大文件/二进制/损坏数据）  
- 质量门禁：虚报数量=直接D级永久失败

升级目标：B级 → 真A级（6/8 → 8/8验证通过，零瑕疵）

---

工单矩阵（3 Agent并行-地狱级）

工单 B-01/03 【HTML转义补全-地狱版】- 唐音
目标：补齐缺口3处HTML转义，真实达到10处，消除02号审计抓包的虚报问题

输入基线：  
- 当前代码：`src/bench/reports/html-generator.js`（实际7处，02号审计V3验证）  
- 02号审计结论：声称10处实际7处，缺口3处（version、timestamp等字段遗漏）  
- 审计命令：`grep -n "escapeHtml" src/bench/reports/html-generator.js | wc -l`（当前输出7）  

输出交付物：  
1. `src/bench/reports/html-generator.js`（修改后，真实10处escapeHtml）  
2. `HAJIMI-BENCH-B-01-03-HTML-ESCAPE-HELL-白皮书-v1.0.md`（4章标准）  
3. `HAJIMI-BENCH-B-01-03-HTML-ESCAPE-HELL-自测表-v1.0.md`（16项刀刃+10项P4）  

刀刃风险自测表（16项，全部手动勾选）：

用例ID	类别	场景	验证命令（必须可复制）	通过标准	状态（唐音填）	
HELL-HTML-001	FUNC	version字段转义	`grep "escapeHtml.*version" src/bench/reports/html-generator.js`	命中	[ ]	
HELL-HTML-002	FUNC	timestamp字段转义	`grep "escapeHtml.*timestamp" src/bench/reports/html-generator.js`	命中	[ ]	
HELL-HTML-003	FUNC	subtitle字段转义	`grep "escapeHtml.*subtitle" src/bench/reports/html-generator.js`	命中	[ ]	
HELL-HTML-004	FUNC	原有7处未损坏	`grep -c "escapeHtml" src/bench/reports/html-generator.js`	输出=10（非≥10）	[ ]	
HELL-HTML-005	FUNC	无重复转义	人工检查同一字段不转义2次	无重复	[ ]	
HELL-HTML-NEG-001	NEG	恶意脚本注入	生成含`<script>alert(1)</script>`的测试数据，查看报告HTML	页面无弹窗，源码显示转义	[ ]	
HELL-HTML-NEG-002	NEG	HTML标签逃逸	生成含`<img src=x onerror=alert(1)>`的测试数据	无弹窗	[ ]	
HELL-HTML-NEG-003	NEG	属性注入	生成含`\" onclick=\"alert(1)`的测试数据	无弹窗	[ ]	
HELL-REG-001	RG	回归测试	`npm run bench`生成报告无报错	Exit 0	[ ]	
HELL-REG-002	RG	报告可读性	转义后HTML标签显示为文本而非执行	肉眼可见	[ ]	
HELL-UX-001	UX	特殊字符显示	含`<>\"&`的报告正常显示	无乱码	[ ]	
HELL-HONESTY-001	UX	数量诚实声明	白皮书明确写明\"真实10处，无虚报\"	文档存在	[ ]	

P4自测轻量检查表（10项，全部手动勾选）：

检查ID	检查项	覆盖情况（唐音填）	
P4-HELL-001	3处缺口全部补齐（version/timestamp/subtitle）	[ ]	
P4-HELL-002	真实数量=10处（非声称≥10）	[ ]	
P4-HELL-003	恶意脚本注入测试通过	[ ]	
P4-HELL-004	HTML标签逃逸测试通过	[ ]	
P4-HELL-005	属性注入测试通过	[ ]	
P4-HELL-006	回归测试通过（npm run bench）	[ ]	
P4-HELL-007	白皮书诚实声明\"无虚报\"	[ ]	
P4-HELL-008	02号审计V3验证命令通过（输出=10）	[ ]	
P4-HELL-009	16项刀刃全部手动勾选	[ ]	
P4-HELL-010	全部3件套交付物落盘	[ ]	

D级红线（地狱级，触发即永久失败）：
1. 虚报数量：声称10处实际<10处 → 永久禁用（02号审计抓包重演）
2. 同一字段重复转义（浪费性能） → D级
3. 恶意脚本注入未防御 → D级
4. 未手动勾选自测表（自动生成[x]） → D级
5. 未写诚实声明（隐瞒02号审计问题） → D级

验收标准（数值化，零容忍）：

验收项	验收命令	通过标准	失败标准（D级）	
真实数量	`grep -c "escapeHtml" src/bench/reports/html-generator.js`	输出=10	输出<10	
缺口补齐	`grep "escapeHtml.*version" src/bench/reports/html-generator.js`	命中	未命中	
缺口补齐	`grep "escapeHtml.*timestamp" src/bench/reports/html-generator.js`	命中	未命中	
缺口补齐	`grep "escapeHtml.*subtitle" src/bench/reports/html-generator.js`	命中	未命中	
恶意注入	人工检查报告HTML	无弹窗	有弹窗	
诚实声明	`grep "真实10处\\|无虚报" HAJIMI-BENCH-B-01-03-HTML-ESCAPE-HELL-白皮书-v1.0.md`	命中	未命中	

---

工单 B-02/03 【npm test运行器修复-地狱版】- 黄瓜睦
目标：彻底解决stdio继承问题，`npm test`必须6/6全绿通过，消除02号审计V7异常

输入基线：  
- 当前代码：`scripts/test-runner.js`（spawn实现但执行异常，02号审计V7失败）  
- 02号审计结论：npm test执行异常，但单独测试可运行（stdio继承问题）  
- 审计命令：`npm test`（当前异常）vs `node tests/bench/roundtrip.test.js`（当前正常）  

输出交付物：  
1. `scripts/test-runner.js`（修改后，`npm test` 6/6全绿）  
2. `package.json`（如需要修改test脚本）  
3. `HAJIMI-BENCH-B-02-03-TEST-RUNNER-HELL-白皮书-v1.0.md`  
4. `HAJIMI-BENCH-B-02-03-TEST-RUNNER-HELL-自测表-v1.0.md`  

刀刃风险自测表（16项，全部手动勾选）：

用例ID	类别	场景	验证命令	通过标准	状态（黄瓜睦填）	
HELL-TEST-001	FUNC	spawn实现	`grep "spawn" scripts/test-runner.js`	命中	[ ]	
HELL-TEST-002	FUNC	stdio正确继承	`grep "stdio.*inherit" scripts/test-runner.js`	命中	[ ]	
HELL-TEST-003	FUNC	npm test全绿	`npm test`	输出\"6/6通过\"，Exit 0	[ ]	
HELL-TEST-004	FUNC	退出码传递	`npm test; echo $?`（故意失败测试）	失败时非0	[ ]	
HELL-TEST-005	FUNC	实时输出	运行中实时显示测试进度	无延迟	[ ]	
HELL-TEST-NEG-001	NEG	大输出不阻塞	测试用例输出10MB日志	不卡死	[ ]	
HELL-TEST-NEG-002	NEG	超时处理	测试用例死循环	超时退出	[ ]	
HELL-TEST-NEG-003	NEG	子进程崩溃	测试用例抛出未捕获异常	不挂起	[ ]	
HELL-REG-001	RG	原有测试仍通过	`node tests/bench/roundtrip.test.js`	12/12通过	[ ]	
HELL-UX-001	UX	错误信息可读	失败时显示清晰错误堆栈	肉眼可见	[ ]	
HELL-HONESTY-001	UX	诚实声明	白皮书写明\"解决02号审计V7异常\"	文档存在	[ ]	

P4自测轻量检查表（10项）：

检查ID	检查项	覆盖情况（黄瓜睦填）	
P4-HELL-001	npm test 6/6全绿通过	[ ]	
P4-HELL-002	退出码正确传递	[ ]	
P4-HELL-003	大输出不阻塞（10MB测试）	[ ]	
P4-HELL-004	超时处理机制	[ ]	
P4-HELL-005	子进程崩溃处理	[ ]	
P4-HELL-006	实时输出无延迟	[ ]	
P4-HELL-007	02号审计V7验证通过	[ ]	
P4-HELL-008	白皮书诚实声明	[ ]	
P4-HELL-009	16项刀刃全部手动勾选	[ ]	
P4-HELL-010	全部4件套交付物落盘	[ ]	

D级红线：
1. `npm test`仍异常/失败 → 永久禁用
2. 仍使用execSync → 永久禁用
3. 大输出（10MB）卡死 → D级
4. 退出码传递错误（失败显示成功） → D级

验收标准：

验收项	验收命令	通过标准	失败标准（D级）	
npm test全绿	`npm test`	输出\"通过: 6/6\"	异常或失败	
退出码	`npm test; echo $?`（失败测试）	非0	0	
大输出	人工测试10MB日志	不卡死	卡死	

---

工单 B-03/03 【边界测试补充-地狱版】- 奶龙娘
目标：真正的4类边界测试（非空壳），覆盖空数据/大文件/二进制/损坏数据，消除02号审计"覆盖不足"指控

输入基线：  
- 当前代码：`tests/bench/boundary-*.test.js`（文件存在但内容空壳/覆盖不足，02号审计Q3发现）  
- 02号审计结论：缺乏空数据、大文件、二进制、损坏数据负面路径测试  
- 审计抽查：随机打开1个文件可能是`console.log('TODO')`或模板代码  

输出交付物：
1. 
 tests/bench/boundary-empty.test.js （真测试：空base/空target/null/undefined）
2. 
 tests/bench/boundary-large.test.js （真测试：100MB文件，模拟大内存压力）
3. 
 tests/bench/boundary-binary.test.js （真测试：0x00/null字节/控制字符/0xFF）
4. 
 tests/bench/boundary-corrupt.test.js （真测试：损坏数据/截断数据/非法魔法字节）
5. 
 HAJIMI-BENCH-B-03-03-BOUNDARY-HELL-白皮书-v1.0.md 
6. 
 HAJIMI-BENCH-B-03-03-BOUNDARY-HELL-自测表-v1.0.md 
 
 刀刃风险自测表（16项，全部手动勾选）：
 
 用例ID	类别	场景	验证命令	通过标准	状态（奶龙娘填）	
HELL-BOUND-001	FUNC	空base数组	`node tests/bench/boundary-empty.test.js`	Pass	[ ]	
HELL-BOUND-002	FUNC	空target数组	`node tests/bench/boundary-empty.test.js`	Pass	[ ]	
HELL-BOUND-003	FUNC	null输入	`node tests/bench/boundary-empty.test.js`	优雅报错	[ ]	
HELL-BOUND-004	FUNC	undefined输入	`node tests/bench/boundary-empty.test.js`	优雅报错	[ ]	
HELL-BOUND-005	FUNC	100MB文件	`node tests/bench/boundary-large.test.js`	Pass，内存<500MB	[ ]	
HELL-BOUND-006	FUNC	0x00字节	`node tests/bench/boundary-binary.test.js`	Pass	[ ]	
HELL-BOUND-007	FUNC	控制字符	`node tests/bench/boundary-binary.test.js`	Pass	[ ]	
HELL-BOUND-008	FUNC	损坏魔法字节	`node tests/bench/boundary-corrupt.test.js`	优雅报错	[ ]	
HELL-BOUND-009	FUNC	截断数据	`node tests/bench/boundary-corrupt.test.js`	优雅报错	[ ]	
HELL-BOUND-NEG-001	NEG	超大内存申请	尝试分配1GB	拒绝或OOM处理	[ ]	
HELL-BOUND-NEG-002	NEG	负数长度	传入-1作为长度	优雅报错	[ ]	
HELL-HONESTY-001	UX	非空壳声明	白皮书写明\"非TODO/模板代码，真实测试逻辑\"	文档存在	[ ]

P4自测轻量检查表（10项）：

检查ID	检查项	覆盖情况（奶龙娘填）	
P4-HELL-001	空数据测试（4场景）	[ ]	
P4-HELL-002	大文件测试（100MB）	[ ]	
P4-HELL-003	二进制测试（0x00/控制字符）	[ ]	
P4-HELL-004	损坏数据测试（魔法字节/截断）	[ ]	
P4-HELL-005	4个测试文件全部非空壳（无TODO）	[ ]	
P4-HELL-006	负面路径测试通过	[ ]	
P4-HELL-007	02号审计Q3问题已解决	[ ]	
P4-HELL-008	白皮书非空壳声明	[ ]	
P4-HELL-009	16项刀刃全部手动勾选	[ ]	
P4-HELL-010	全部6件套交付物落盘	[ ]

D级红线：
1. 
空壳文件：测试文件含 TODO / console.log / 占位符  → 永久禁用
2. 
虚假测试：测试用例不实际调用被测函数 → 永久禁用
3. 
遗漏类别：4类中任意1类缺失 → D级
4. 
崩溃：空数据导致崩溃 → D级

验收标准：

验收项	验收命令	通过标准	失败标准（D级）	
非空壳	`grep -i \"todo\\|占位\\|console.log\" tests/bench/boundary-*.test.js`	无结果	命中	
4类齐全	`ls tests/bench/boundary-.test.js	wc -l`	输出=4	
空数据	`node tests/bench/boundary-empty.test.js`	Exit 0	崩溃	
大文件	`node tests/bench/boundary-large.test.js`	Pass	失败	
二进制	`node tests/bench/boundary-binary.test.js`	Pass	失败	
损坏数据	`node tests/bench/boundary-corrupt.test.js`	Pass	失败

质量门禁（开工前自检）
 
已阅读02号审计报告（DEBT-003/004/005确认）
 
已查看02号审计抓包证据（7处转义/npm test异常/空壳测试）

理解目标：真A级（8/8验证通过），非B级

验收标准（数值化，零容忍）

验收项	命令	通过标准	失败标准	
B-01完成	`grep -c "escapeHtml"`	输出=10	<10	
B-01缺口	`grep "escapeHtml.*version"`	命中	未命中	
B-02完成	`npm test`	6/6通过	异常/失败	
B-03非空壳	`grep -i "todo" tests/bench/boundary-*.test.js`	无结果	命中	
B-03数量	`ls tests/bench/boundary-.test.js	wc -l`	4	
综合评级	03号审计	A/Go	B/返工

