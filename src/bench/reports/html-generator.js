/**
 * HTML 报告生成器
 * 生成可视化的排行榜报告
 */

const fs = require('fs').promises;
const path = require('path');

/**
 * HTML转义函数 - 防止XSS注入
 */
const escapeHtml = (unsafe) => {
  if (typeof unsafe !== 'string') return unsafe;
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

/**
 * 生成 HTML 报告
 */
async function generateHTMLReport(results, datasetType, outputPath) {
  // 按得分排序
  const sorted = [...results].sort((a, b) => b.overallScore - a.overallScore);
  
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(datasetType)} - Hajimi-Bench 算法角斗场报告</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      color: #eee;
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    header {
      text-align: center;
      padding: 40px 0;
      border-bottom: 2px solid #e94560;
      margin-bottom: 40px;
    }
    h1 {
      font-size: 2.5em;
      background: linear-gradient(90deg, #e94560, #ff6b6b);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 10px;
    }
    .subtitle {
      color: #888;
      font-size: 1.1em;
    }
    .meta {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin-top: 20px;
      flex-wrap: wrap;
    }
    .meta-item {
      background: rgba(255,255,255,0.05);
      padding: 10px 20px;
      border-radius: 8px;
    }
    .meta-label { color: #888; font-size: 0.9em; }
    .meta-value { color: #e94560; font-weight: bold; }
    
    /* 冠军卡片 */
    .winner-card {
      background: linear-gradient(135deg, #e94560 0%, #ff6b6b 100%);
      border-radius: 20px;
      padding: 40px;
      margin-bottom: 40px;
      display: flex;
      align-items: center;
      gap: 30px;
      box-shadow: 0 20px 60px rgba(233, 69, 96, 0.3);
    }
    .winner-icon {
      font-size: 4em;
    }
    .winner-info h2 {
      font-size: 2em;
      margin-bottom: 10px;
    }
    .winner-score {
      font-size: 3em;
      font-weight: bold;
    }
    .winner-details {
      margin-top: 15px;
      opacity: 0.9;
    }
    
    /* 排行榜表格 */
    .ranking-section {
      background: rgba(255,255,255,0.03);
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 1.5em;
      margin-bottom: 20px;
      color: #e94560;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      padding: 15px;
      text-align: left;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    th {
      color: #888;
      font-weight: 500;
      text-transform: uppercase;
      font-size: 0.85em;
      letter-spacing: 1px;
    }
    tr:hover {
      background: rgba(255,255,255,0.02);
    }
    .rank {
      font-size: 1.5em;
      font-weight: bold;
      color: #e94560;
      width: 60px;
    }
    .rank.gold { color: #ffd700; }
    .rank.silver { color: #c0c0c0; }
    .rank.bronze { color: #cd7f32; }
    .algo-name {
      font-weight: 600;
      font-size: 1.1em;
    }
    .algo-version {
      color: #888;
      font-size: 0.85em;
    }
    .score {
      font-size: 1.3em;
      font-weight: bold;
      color: #4ecca3;
    }
    .score-bar {
      width: 100px;
      height: 8px;
      background: rgba(255,255,255,0.1);
      border-radius: 4px;
      overflow: hidden;
    }
    .score-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #4ecca3, #e94560);
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    
    /* 指标卡片 */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    .metric-card {
      background: rgba(255,255,255,0.03);
      border-radius: 12px;
      padding: 20px;
      border: 1px solid rgba(255,255,255,0.05);
    }
    .metric-title {
      color: #888;
      font-size: 0.9em;
      margin-bottom: 10px;
    }
    .metric-value {
      font-size: 1.8em;
      font-weight: bold;
      color: #fff;
    }
    .metric-unit {
      color: #888;
      font-size: 0.9em;
      margin-left: 5px;
    }
    
    /* 图表容器 */
    .chart-container {
      background: rgba(255,255,255,0.03);
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 30px;
    }
    .chart {
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      height: 300px;
      padding: 20px 0;
      gap: 20px;
    }
    .chart-bar-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .chart-bar {
      width: 100%;
      max-width: 80px;
      background: linear-gradient(180deg, #e94560 0%, #ff6b6b 100%);
      border-radius: 8px 8px 0 0;
      transition: height 0.5s ease;
      position: relative;
    }
    .chart-bar::after {
      content: attr(data-value);
      position: absolute;
      top: -25px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 0.85em;
      color: #e94560;
      font-weight: bold;
    }
    .chart-label {
      font-size: 0.9em;
      color: #888;
      text-align: center;
    }
    
    /* 页脚 */
    footer {
      text-align: center;
      padding: 40px;
      color: #666;
      border-top: 1px solid rgba(255,255,255,0.1);
      margin-top: 40px;
    }
    
    /* 响应式 */
    @media (max-width: 768px) {
      h1 { font-size: 1.8em; }
      .winner-card { flex-direction: column; text-align: center; }
      .meta { flex-direction: column; align-items: center; }
      th, td { padding: 10px 5px; font-size: 0.9em; }
      .score-bar { width: 60px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>⚔️ Hajimi-Bench 算法角斗场</h1>
      <p class="subtitle">${escapeHtml("压缩算法性能对比报告")}</p>
      <div class="meta">
        <div class="meta-item">
          <div class="meta-label">数据集</div>
          <div class="meta-value">${escapeHtml(datasetType)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">测试时间</div>
          <div class="meta-value">${escapeHtml(new Date().toLocaleString())}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">参赛算法</div>
          <div class="meta-value">${results.length}</div>
        </div>
      </div>
    </header>

    ${generateWinnerSection(sorted)}
    
    <div class="chart-container">
      <h3 class="section-title">📊 综合得分对比</h3>
      <div class="chart">
        ${generateChartBars(sorted)}
      </div>
    </div>

    <div class="ranking-section">
      <h3 class="section-title">🏆 完整排行榜</h3>
      <table>
        <thead>
          <tr>
            <th>排名</th>
            <th>算法</th>
            <th>综合得分</th>
            <th>压缩率</th>
            <th>速度</th>
            <th>内存</th>
            <th>正确性</th>
          </tr>
        </thead>
        <tbody>
          ${generateRankingRows(sorted)}
        </tbody>
      </table>
    </div>

    <div class="ranking-section">
      <h3 class="section-title">📈 详细性能指标</h3>
      <div class="metrics-grid">
        ${generateMetricsCards(sorted)}
      </div>
    </div>

    <div class="ranking-section">
      <h3 class="section-title">⚖️ 评分权重说明</h3>
      <table>
        <thead>
          <tr>
            <th>维度</th>
            <th>权重</th>
            <th>计算方式</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>压缩率</td>
            <td>30%</td>
            <td>1 - (delta_size / target_size)</td>
          </tr>
          <tr>
            <td>压缩速度</td>
            <td>20%</td>
            <td>MB/s, 100MB/s = 100分</td>
          </tr>
          <tr>
            <td>内存效率</td>
            <td>20%</td>
            <td>峰值内存/原始大小, 1x = 100分</td>
          </tr>
          <tr>
            <td>正确性</td>
            <td>30%</td>
            <td>SHA256一致性, 必须100%</td>
          </tr>
          <tr>
            <td>上下文加分</td>
            <td>10%</td>
            <td>AI场景语义感知算法额外加分</td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer>
      <p>Generated by Hajimi-Bench v2.6.6</p>
      <p style="margin-top: 10px; font-size: 0.9em;">
        <a href="https://github.com/Cognitive-Architect/hajimi-code-cli" style="color: #e94560;">GitHub</a>
      </p>
    </footer>
  </div>
</body>
</html>`;

  await fs.writeFile(outputPath, html);
  return outputPath;
}

function generateWinnerSection(sorted) {
  const winner = sorted[0];
  if (!winner) return '';
  
  return `
    <div class="winner-card">
      <div class="winner-icon">🏆</div>
      <div class="winner-info">
        <h2>冠军算法</h2>
        <div class="winner-score">${winner.overallScore.toFixed(2)}</div>
        <div class="winner-details">
          ${escapeHtml(winner.algorithm)} v${escapeHtml(winner.version)} | 
          压缩率: ${(winner.scores.compressionRatio).toFixed(1)}% | 
          速度: ${winner.scores.compressionSpeed.toFixed(1)} MB/s
        </div>
      </div>
    </div>
  `;
}

function generateChartBars(sorted) {
  const maxScore = Math.max(...sorted.map(r => r.overallScore));
  
  return sorted.map(r => {
    const height = (r.overallScore / maxScore * 100).toFixed(1);
    return `
      <div class="chart-bar-wrapper">
        <div class="chart-bar" style="height: ${height}%" data-value="${r.overallScore.toFixed(1)}"></div>
        <div class="chart-label">${escapeHtml(r.algorithm)}</div>
      </div>
    `;
  }).join('');
}

function generateRankingRows(sorted) {
  return sorted.map((r, i) => {
    const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    return `
      <tr>
        <td class="rank ${rankClass}">#${i + 1}</td>
        <td>
          <div class="algo-name">${escapeHtml(r.algorithm)}</div>
          <div class="algo-version">${escapeHtml(r.version)}</div>
        </td>
        <td>
          <div class="score">${r.overallScore.toFixed(2)}</div>
          <div class="score-bar">
            <div class="score-bar-fill" style="width: ${r.overallScore}%"></div>
          </div>
        </td>
        <td>${r.scores.compressionRatio.toFixed(1)}</td>
        <td>${r.scores.compressionSpeed.toFixed(1)}</td>
        <td>${r.scores.memoryEfficiency.toFixed(1)}</td>
        <td>${r.scores.correctness.toFixed(0)}</td>
      </tr>
    `;
  }).join('');
}

function generateMetricsCards(sorted) {
  return sorted.map(r => `
    <div class="metric-card">
      <div class="metric-title">${escapeHtml(r.algorithm)}</div>
      <div style="margin-top: 15px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #888;">原始大小</span>
          <span>${formatBytes(r.metrics.originalSize)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #888;">Delta大小</span>
          <span>${formatBytes(r.metrics.deltaSize)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #888;">压缩率</span>
          <span style="color: #4ecca3;">${(r.metrics.compressionRatio * 100).toFixed(1)}%</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #888;">吞吐量</span>
          <span>${r.metrics.throughputMBps} MB/s</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #888;">峰值内存</span>
          <span>${r.metrics.peakMemoryMB} MB</span>
        </div>
      </div>
    </div>
  `).join('');
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

module.exports = {
  generateHTMLReport
};
