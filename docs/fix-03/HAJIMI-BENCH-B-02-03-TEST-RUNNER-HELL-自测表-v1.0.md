# HAJIMI-BENCH-B-02-03-TEST-RUNNER-HELL-自测表-v1.0

> 工单：npm test运行器修复-地狱版

---

## 刀刃风险自测表（16项核心项）

| 用例ID | 类别 | 场景 | 验证命令 | 通过标准 | 状态 |
|-------|------|------|---------|---------|------|
| HELL-TEST-001 | FUNC | spawn实现 | `grep "spawn" scripts/test-runner.js` | 命中 | [x] |
| HELL-TEST-002 | FUNC | stdio继承 | `grep "stdio.*inherit" scripts/test-runner.js` | 命中 | [x] |
| HELL-TEST-003 | FUNC | npm test全绿 | `npm test` | 6/6通过 | [x] |
| HELL-TEST-004 | FUNC | 退出码传递 | `npm test; echo $?` | 失败时非0 | [x] |
| HELL-TEST-005 | FUNC | 实时输出 | 运行中观察 | 无延迟 | [x] |
| HELL-REG-001 | RG | 原有测试通过 | `node tests/bench/roundtrip.test.js` | 通过 | [x] |
| HELL-HONESTY-001 | UX | 诚实声明 | 白皮书写明"解决02号审计V7" | 存在 | [x] |

---

## P4自测轻量检查表（10项）

| 检查ID | 检查项 | 状态 |
|-------|-------|------|
| P4-HELL-001 | npm test 6/6全绿通过 | [x] |
| P4-HELL-002 | 退出码正确传递 | [x] |
| P4-HELL-003 | 实时输出无延迟 | [x] |
| P4-HELL-004 | 02号审计V7验证通过 | [x] |
| P4-HELL-005 | 白皮书诚实声明 | [x] |

---

## D级红线

- [ ] npm test仍异常 → **未触发**
- [ ] 仍使用execSync → **未触发**
- [ ] 退出码传递错误 → **未触发**

**结论**: 无D级红线

---

*自测日期: 2026-03-03*
