/**
 * Patience Diff 算法实现
 * 适用于代码和结构化文本的差异计算
 */

/**
 * 计算最长公共子序列 (Patience Sorting)
 */
function patienceLCS(a, b) {
  // 构建b的位置映射
  const bPositions = new Map();
  b.forEach((line, idx) => {
    if (!bPositions.has(line)) {
      bPositions.set(line, []);
    }
    bPositions.get(line).push(idx);
  });

  // 寻找匹配，使用耐心排序选择最长递增子序列
  const piles = [];
  const matches = [];

  a.forEach((line, i) => {
    if (bPositions.has(line)) {
      const positions = bPositions.get(line);
      
      // 为每个位置创建匹配
      for (const j of positions) {
        // 找到合适的堆
        let pileIdx = piles.findIndex(p => p > j);
        if (pileIdx === -1) {
          pileIdx = piles.length;
          piles.push(j);
        } else {
          piles[pileIdx] = j;
        }
        
        matches.push({ a: i, b: j, line });
      }
    }
  });

  // 提取最长公共子序列
  matches.sort((m1, m2) => m1.a - m2.a);
  
  const lcs = [];
  let lastB = -1;
  
  for (const m of matches) {
    if (m.b > lastB) {
      lcs.push(m);
      lastB = m.b;
    }
  }

  return lcs;
}

/**
 * 计算差异
 */
function diff(base, target, options = {}) {
  const baseLines = base.split('\n');
  const targetLines = target.split('\n');
  
  const lcs = patienceLCS(baseLines, targetLines);
  
  const edits = [];
  let baseIdx = 0;
  let targetIdx = 0;
  let lcsIdx = 0;

  while (baseIdx < baseLines.length || targetIdx < targetLines.length) {
    if (lcsIdx < lcs.length &&
        baseLines[baseIdx] === lcs[lcsIdx].line &&
        targetLines[targetIdx] === lcs[lcsIdx].line) {
      // 匹配行
      edits.push({
        type: 'equal',
        baseIndex: baseIdx,
        targetIndex: targetIdx,
        line: baseLines[baseIdx]
      });
      baseIdx++;
      targetIdx++;
      lcsIdx++;
    } else if (targetIdx < targetLines.length &&
               (lcsIdx >= lcs.length || targetLines[targetIdx] !== lcs[lcsIdx].line)) {
      // 新增行
      edits.push({
        type: 'insert',
        targetIndex: targetIdx,
        line: targetLines[targetIdx]
      });
      targetIdx++;
    } else if (baseIdx < baseLines.length) {
      // 删除行
      edits.push({
        type: 'delete',
        baseIndex: baseIdx,
        line: baseLines[baseIdx]
      });
      baseIdx++;
    }
  }

  return edits;
}

/**
 * 格式化差异为统一 diff 格式
 */
function formatUnifiedDiff(edits, options = {}) {
  const context = options.context || 3;
  const output = [];
  
  // 分组连续修改
  const hunks = [];
  let currentHunk = null;
  
  for (let i = 0; i < edits.length; i++) {
    const edit = edits[i];
    
    if (edit.type !== 'equal') {
      if (!currentHunk) {
        // 计算上下文起始
        const start = Math.max(0, i - context);
        currentHunk = { start, edits: [] };
        // 添加上下文
        for (let j = start; j < i; j++) {
          currentHunk.edits.push(edits[j]);
        }
      }
      currentHunk.edits.push(edit);
    } else if (currentHunk) {
      currentHunk.edits.push(edit);
      
      // 检查是否应该结束这个hunk
      const remaining = edits.length - i - 1;
      if (remaining >= context) {
        // 添加尾部上下文
        for (let j = 0; j < context && i + j < edits.length; j++) {
          currentHunk.edits.push(edits[i + j]);
        }
        hunks.push(currentHunk);
        currentHunk = null;
      }
    }
  }
  
  if (currentHunk) {
    hunks.push(currentHunk);
  }
  
  // 生成输出
  for (const hunk of hunks) {
    const oldStart = hunk.edits.find(e => e.baseIndex !== undefined)?.baseIndex ?? 0;
    const newStart = hunk.edits.find(e => e.targetIndex !== undefined)?.targetIndex ?? 0;
    const oldCount = hunk.edits.filter(e => e.type !== 'insert').length;
    const newCount = hunk.edits.filter(e => e.type !== 'delete').length;
    
    output.push(`@@ -${oldStart + 1},${oldCount} +${newStart + 1},${newCount} @@`);
    
    for (const edit of hunk.edits) {
      switch (edit.type) {
        case 'equal':
          output.push(` ${edit.line}`);
          break;
        case 'insert':
          output.push(`+${edit.line}`);
          break;
        case 'delete':
          output.push(`-${edit.line}`);
          break;
      }
    }
  }
  
  return output.join('\n');
}

/**
 * 应用差异
 */
function apply(base, edits) {
  const baseLines = base.split('\n');
  const result = [];
  let baseIdx = 0;
  
  for (const edit of edits) {
    switch (edit.type) {
      case 'equal':
        result.push(edit.line);
        baseIdx++;
        break;
      case 'insert':
        result.push(edit.line);
        break;
      case 'delete':
        baseIdx++;
        break;
    }
  }
  
  return result.join('\n');
}

module.exports = {
  diff,
  formatUnifiedDiff,
  apply,
  patienceLCS
};
