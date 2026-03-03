/**
 * 排行榜生成器
 * 生成算法排名和对比报告
 */

const fs = require('fs').promises;
const path = require('path');

/**
 * 生成排行榜
 */
function generateRanking(results) {
  // 按综合得分排序
  const sorted = [...results].sort((a, b) => b.overallScore - a.overallScore);
  
  // 添加排名
  return sorted.map((result, index) => ({
    rank: index + 1,
    ...result,
    isWinner: index === 0
  }));
}

/**
 * 生成对比表格
 */
function generateComparisonTable(ranked) {
  const headers = ['排名', '算法', '综合得分', '压缩率', '压缩速度', '内存效率', '正确性', '上下文加分'];
  
  const rows = ranked.map(r => [
    r.rank.toString(),
    r.algorithm,
    r.overallScore.toFixed(2),
    r.scores.compressionRatio.toFixed(1),
    r.scores.compressionSpeed.toFixed(1),
    r.scores.memoryEfficiency.toFixed(1),
    r.scores.correctness.toFixed(0),
    r.scores.contextAwarenessBonus.toFixed(0)
  ]);
  
  // 计算列宽
  const colWidths = headers.map((h, i) => {
    const maxDataWidth = Math.max(...rows.map(r => r[i].length));
    return Math.max(h.length, maxDataWidth) + 2;
  });
  
  // 生成表格
  let table = '';
  
  // 表头
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+\n';
  table += '|' + headers.map((h, i) => ` ${h.padEnd(colWidths[i] - 1)}`).join('|') + '|\n';
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+\n';
  
  // 数据行
  for (const row of rows) {
    table += '|' + row.map((cell, i) => ` ${cell.padEnd(colWidths[i] - 1)}`).join('|') + '|\n';
  }
  
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+';
  
  return table;
}

/**
 * 生成详细指标表格
 */
function generateMetricsTable(ranked) {
  const headers = ['算法', '原始大小', 'Delta大小', '压缩率%', '压缩耗时', '解压耗时', '吞吐量MB/s', '内存MB'];
  
  const rows = ranked.map(r => [
    r.algorithm,
    formatBytes(r.metrics.originalSize),
    formatBytes(r.metrics.deltaSize),
    (r.metrics.compressionRatio * 100).toFixed(1),
    `${r.metrics.compressTimeMs}ms`,
    `${r.metrics.decompressTimeMs}ms`,
    r.metrics.throughputMBps,
    r.metrics.peakMemoryMB
  ]);
  
  const colWidths = headers.map((h, i) => {
    const maxDataWidth = Math.max(...rows.map(r => r[i].length));
    return Math.max(h.length, maxDataWidth) + 2;
  });
  
  let table = '';
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+\n';
  table += '|' + headers.map((h, i) => ` ${h.padEnd(colWidths[i] - 1)}`).join('|') + '|\n';
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+\n';
  
  for (const row of rows) {
    table += '|' + row.map((cell, i) => ` ${cell.padEnd(colWidths[i] - 1)}`).join('|') + '|\n';
  }
  
  table += '+' + colWidths.map(w => '-'.repeat(w)).join('+') + '+';
  
  return table;
}

/**
 * 格式化字节
 */
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/**
 * 生成冠军分析
 */
function generateWinnerAnalysis(ranked, datasetType) {
  const winner = ranked[0];
  const runnerUp = ranked[1];
  
  if (!winner || !runnerUp) return '';
  
  const lead = winner.overallScore - runnerUp.overallScore;
  
  let analysis = `🏆 冠军: ${winner.algorithm} v${winner.version}\n`;
  analysis += `   综合得分: ${winner.overallScore.toFixed(2)}\n`;
  analysis += `   领先优势: ${lead.toFixed(2)}分 (${(lead / runnerUp.overallScore * 100).toFixed(1)}%)\n\n`;
  
  // 分析优势维度
  const advantages = [];
  if (winner.scores.compressionRatio > runnerUp.scores.compressionRatio + 10) {
    advantages.push('压缩率');
  }
  if (winner.scores.compressionSpeed > runnerUp.scores.compressionSpeed + 10) {
    advantages.push('压缩速度');
  }
  if (winner.scores.memoryEfficiency > runnerUp.scores.memoryEfficiency + 10) {
    advantages.push('内存效率');
  }
  if (winner.scores.contextAwarenessBonus > runnerUp.scores.contextAwarenessBonus) {
    advantages.push('上下文感知');
  }
  
  if (advantages.length > 0) {
    analysis += `   核心优势: ${advantages.join('、')}\n`;
  }
  
  // AI场景特殊分析
  if (datasetType === 'ai-chat' && winner.algorithm === 'hajimi-diff') {
    analysis += `\n   ✨ AI对话场景下Hajimi-Diff表现优异！\n`;
    analysis += `      语义感知差分算法带来 ${(winner.scores.contextAwarenessBonus * 0.1).toFixed(1)} 分额外加成\n`;
  }
  
  return analysis;
}

/**
 * 生成完整排行榜报告
 */
async function generateRankingReport(results, datasetType, outputPath) {
  const ranked = generateRanking(results);
  
  let report = '';
  report += '='.repeat(70) + '\n';
  report += `         Hajimi-Bench 算法角斗场 - 排行榜\n`;
  report += `         数据集: ${datasetType}\n`;
  report += `         时间: ${new Date().toISOString()}\n`;
  report += '='.repeat(70) + '\n\n';
  
  report += generateWinnerAnalysis(ranked, datasetType) + '\n';
  
  report += '-'.repeat(70) + '\n';
  report += '                        综合评分排行\n';
  report += '-'.repeat(70) + '\n';
  report += generateComparisonTable(ranked) + '\n\n';
  
  report += '-'.repeat(70) + '\n';
  report += '                        详细性能指标\n';
  report += '-'.repeat(70) + '\n';
  report += generateMetricsTable(ranked) + '\n\n';
  
  report += '-'.repeat(70) + '\n';
  report += '                        评分权重说明\n';
  report += '-'.repeat(70) + '\n';
  report += '压缩率(30%): 1 - (delta_size / target_size)\n';
  report += '压缩速度(20%): MB/s，100MB/s=100分\n';
  report += '内存效率(20%): 峰值内存/原始大小，1x=100分\n';
  report += '正确性(30%): SHA256一致性，必须100%，否则0分\n';
  report += '上下文加分(10%): AI场景下语义感知算法额外加分\n';
  report += '='.repeat(70) + '\n';
  
  // 保存到文件
  if (outputPath) {
    await fs.writeFile(outputPath, report);
  }
  
  return report;
}

module.exports = {
  generateRanking,
  generateComparisonTable,
  generateMetricsTable,
  generateRankingReport,
  formatBytes
};
