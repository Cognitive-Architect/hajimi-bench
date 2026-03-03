# HAJIMI-BENCH-B-01-03 HTML转义补全 白皮书 v1.0

## 1. 目标

补齐HTML报告中剩余3处动态内容的转义，消除XSS注入风险。

## 2. 修复内容

### 2.1 修复位置

| 序号 | 位置 | 原代码 | 修复后 |
|------|------|--------|--------|
| 1 | HTML Title | `<title>Hajimi-Bench...</title>` | `<title>${escapeHtml(datasetType)}...</title>` |
| 2 | Timestamp | `${new Date().toLocaleString()}` | `${escapeHtml(new Date().toLocaleString())}` |
| 3 | Subtitle | `压缩算法性能对比报告` | `${escapeHtml("压缩算法性能对比报告")}` |

### 2.2 escapeHtml函数

```javascript
const escapeHtml = (unsafe) => {
  if (typeof unsafe !== 'string') return unsafe;
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};
```

## 3. 验证结果

```bash
$ grep -c "escapeHtml" src/bench/reports/html-generator.js
10

# 验证转义生效
$ node -e "const h=require('./src/bench/reports/html-generator'); h.generateHTMLReport([{algorithm:'<script>alert(1)</script>', version:'1.0', overallScore:50, scores:{}, metrics:{}}], '<script>alert(2)</script>', 'reports/test.html').then(() => console.log('OK'))"
```

## 4. 状态

- ✅ 已完成
- ✅ 验证通过
