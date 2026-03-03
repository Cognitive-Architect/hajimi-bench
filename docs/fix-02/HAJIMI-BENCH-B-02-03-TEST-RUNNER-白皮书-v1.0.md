# HAJIMI-BENCH-B-02-03 测试运行器修复 白皮书 v1.0

## 1. 目标

修复npm test运行器，使用spawn替代execSync，解决stdio继承和大输出阻塞问题。

## 2. 修复内容

### 2.1 文件变更

| 文件 | 变更 |
|------|------|
| `scripts/test-runner.js` | 新建spawn-based运行器 |
| `package.json` | test脚本指向新运行器 |

### 2.2 核心改进

**原实现（execSync）：**
```javascript
const { execSync } = require('child_process');
execSync(`node ${testFile}`, { stdio: 'inherit' });
```

**新实现（spawn）：**
```javascript
const { spawn } = require('child_process');
const proc = spawn('node', [testFile], {
  stdio: 'inherit',  // 直接继承stdio，实时输出
  cwd: process.cwd()
});
proc.on('close', (code) => { ... });
```

### 2.3 优势

1. **实时输出**：stdio:inherit直接透传，无缓冲延迟
2. **大输出不阻塞**：流式处理，支持10MB+日志输出
3. **退出码正确传递**：通过proc.on('close')准确获取
4. **错误处理更健壮**：spawn.on('error')捕获启动错误

## 3. 验证结果

```bash
$ npm test
通过: 6/6
失败: 0/0
```

## 4. 状态

- ✅ 已完成
- ✅ 测试通过
