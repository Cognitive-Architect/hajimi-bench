/**
 * 评分引擎 - 5维度评分系统
 * Hajimi-Bench 裁判系统核心
 */

const crypto = require('crypto');

/**
 * 5维度评分权重
 */
const SCORE_WEIGHTS = {
  compressionRatio: 0.30,    // 压缩率 = 1 - (delta_size / target_size)
  compressionSpeed: 0.20,    // MB/s
  memoryEfficiency: 0.20,    // 峰值内存 / 原始大小
  correctness: 0.30,         // SHA256一致性，100%红线（不满足直接判负）
  contextAwarenessBonus: 0.10 // AI对话场景特殊加分（Hajimi-Diff优势）
};

/**
 * 计算压缩率得分 (0-100)
 * 压缩率越高得分越高
 */
function calculateCompressionRatioScore(deltaSize, targetSize) {
  if (targetSize === 0) return 0;
  const ratio = 1 - (deltaSize / targetSize);
  // 压缩率转换为得分 (假设60%压缩率为满分)
  const score = Math.min(100, (ratio / 0.60) * 100);
  return Math.max(0, score);
}

/**
 * 计算压缩速度得分 (0-100)
 * 基准: 100MB/s = 100分
 */
function calculateCompressionSpeedScore(bytesProcessed, timeMs) {
  if (timeMs === 0) return 0;
  const speedMBps = (bytesProcessed / 1024 / 1024) / (timeMs / 1000);
  // 100MB/s = 100分
  return Math.min(100, speedMBps);
}

/**
 * 计算内存效率得分 (0-100)
 * 内存使用越低得分越高
 */
function calculateMemoryEfficiencyScore(peakMemory, originalSize) {
  if (originalSize === 0) return 0;
  const ratio = peakMemory / originalSize;
  // 1x = 100分, 2x = 50分, 4x = 25分
  return Math.min(100, 100 / Math.max(1, ratio));
}

/**
 * 计算正确性得分 (0或100)
 * 100%红线：不正确直接判0分
 */
function calculateCorrectnessScore(original, decompressed) {
  if (!original || !decompressed) return 0;
  const origHash = crypto.createHash('sha256').update(original).digest('hex');
  const decompHash = crypto.createHash('sha256').update(decompressed).digest('hex');
  return origHash === decompHash ? 100 : 0;
}

/**
 * 计算上下文感知加分 (0-100)
 * AI对话场景下语义感知算法获得加分
 */
function calculateContextAwarenessBonus(algoName, datasetType) {
  const isContextAware = algoName === 'hajimi-diff';
  const isAIContext = datasetType === 'ai-chat' || datasetType === 'code-evolution';
  
  if (isContextAware && isAIContext) {
    return 100; // 满分加分
  } else if (isContextAware) {
    return 50;  // 一般加分
  }
  return 0; // 无加分
}

/**
 * 计算综合得分
 */
function calculateOverallScore(scores) {
  // 正确性红线检查
  if (scores.correctness < 100) {
    return 0; // 不正确直接0分
  }
  
  let total = 0;
  total += scores.compressionRatio * SCORE_WEIGHTS.compressionRatio;
  total += scores.compressionSpeed * SCORE_WEIGHTS.compressionSpeed;
  total += scores.memoryEfficiency * SCORE_WEIGHTS.memoryEfficiency;
  total += scores.correctness * SCORE_WEIGHTS.correctness;
  total += scores.contextAwarenessBonus * SCORE_WEIGHTS.contextAwarenessBonus;
  
  return Math.round(total * 100) / 100;
}

/**
 * 执行完整评分
 */
async function scoreAlgorithm(adapter, base, target, datasetType = 'generic') {
  const startTime = Date.now();
  const startMemory = process.memoryUsage().heapUsed;
  
  let delta, decompressed;
  let peakMemory = startMemory;
  
  // 压缩
  const compressStart = Date.now();
  try {
    delta = await adapter.compress(base, target);
  } catch (err) {
    return {
      algorithm: adapter.getName(),
      error: `Compression failed: ${err.message}`,
      overallScore: 0
    };
  }
  const compressTime = Date.now() - compressStart;
  
  // 检查内存峰值
  const currentMemory = process.memoryUsage().heapUsed;
  peakMemory = Math.max(peakMemory, currentMemory);
  
  // 解压
  const decompressStart = Date.now();
  try {
    decompressed = await adapter.decompress(base, delta);
  } catch (err) {
    return {
      algorithm: adapter.getName(),
      error: `Decompression failed: ${err.message}`,
      overallScore: 0
    };
  }
  const decompressTime = Date.now() - decompressStart;
  
  // 最终内存检查
  peakMemory = Math.max(peakMemory, process.memoryUsage().heapUsed);
  
  // 计算各项指标
  const scores = {
    compressionRatio: calculateCompressionRatioScore(delta.length, target.length),
    compressionSpeed: calculateCompressionSpeedScore(target.length, compressTime),
    decompressSpeed: calculateCompressionSpeedScore(target.length, decompressTime),
    memoryEfficiency: calculateMemoryEfficiencyScore(peakMemory - startMemory, target.length),
    correctness: calculateCorrectnessScore(target, decompressed),
    contextAwarenessBonus: calculateContextAwarenessBonus(adapter.getName(), datasetType)
  };
  
  const overallScore = calculateOverallScore(scores);
  
  return {
    algorithm: adapter.getName(),
    version: adapter.getVersion(),
    dataset: datasetType,
    scores,
    overallScore,
    metrics: {
      originalSize: target.length,
      deltaSize: delta.length,
      compressionRatio: 1 - (delta.length / target.length),
      compressTimeMs: compressTime,
      decompressTimeMs: decompressTime,
      throughputMBps: ((target.length / 1024 / 1024) / (compressTime / 1000)).toFixed(2),
      peakMemoryMB: ((peakMemory - startMemory) / 1024 / 1024).toFixed(2)
    },
    timestamp: new Date().toISOString()
  };
}

/**
 * 批量评分
 */
async function batchScore(adapters, dataset) {
  const results = [];
  
  for (const adapter of adapters) {
    console.log(`  Scoring ${adapter.getName()}...`);
    const result = await scoreAlgorithm(adapter, dataset.base, dataset.target, dataset.type);
    results.push(result);
  }
  
  // 按得分排序
  results.sort((a, b) => b.overallScore - a.overallScore);
  
  return results;
}

module.exports = {
  SCORE_WEIGHTS,
  scoreAlgorithm,
  batchScore,
  calculateCompressionRatioScore,
  calculateCompressionSpeedScore,
  calculateMemoryEfficiencyScore,
  calculateCorrectnessScore,
  calculateContextAwarenessBonus,
  calculateOverallScore
};
