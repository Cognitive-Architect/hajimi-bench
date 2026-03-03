#!/usr/bin/env node
/**
 * Hajimi-Bench CLI 入口
 * npm run bench -- [options]
 */

const fs = require('fs').promises;
const path = require('path');

// 加载适配器
const hajimiAdapter = require('../adapters/hajimi-adapter');
const zstdAdapter = require('../adapters/zstd-adapter');
const xdelta3Adapter = require('../adapters/xdelta3-adapter');
const bsdiffAdapter = require('../adapters/bsdiff-adapter');

// 加载引擎
const { batchScore } = require('../engine/scorer');
const { generateRankingReport } = require('../engine/ranker');
const { generateHTMLReport } = require('../reports/html-generator');

const VERSION = '2.6.6';

const ALGORITHMS = {
  hajimi: hajimiAdapter,
  zstd: zstdAdapter,
  xdelta3: xdelta3Adapter,
  bsdiff: bsdiffAdapter
};

const DATASETS = {
  'ai-chat': path.join(__dirname, '../../../datasets/ai-chat-contexts'),
  'code-evolution': path.join(__dirname, '../../../datasets/code-evolution'),
  'doc-versions': path.join(__dirname, '../../../datasets/doc-versions'),
  'extreme-boundary': path.join(__dirname, '../../../datasets/extreme-boundary')
};

/**
 * 显示帮助信息
 */
function showHelp() {
  console.log(`
Hajimi-Bench 算法角斗场 v${VERSION}

Usage: npm run bench -- [options]

Options:
  --algorithms=<list>    指定参赛算法 (comma-separated)
                         可选: hajimi, zstd, xdelta3, bsdiff, all
                         默认: all
  
  --dataset=<name>       指定数据集
                         可选: ai-chat, code-evolution, doc-versions, extreme-boundary
                         默认: ai-chat
  
  --output=<format>      输出格式
                         可选: console, json, html
                         默认: console
  
  --verbose              显示详细日志
  
  --help                 显示帮助信息
  
  --version              显示版本号

Examples:
  npm run bench
  npm run bench -- --algorithms=all --dataset=ai-chat
  npm run bench -- --algorithms=hajimi,zstd --output=html
  npm run bench -- --dataset=code-evolution --verbose
`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    algorithms: 'all',
    dataset: 'ai-chat',
    output: 'console',
    verbose: false
  };

  for (const arg of args) {
    if (arg === '--help' || arg === '-h') {
      showHelp();
      process.exit(0);
    }
    if (arg === '--version' || arg === '-v') {
      console.log(VERSION);
      process.exit(0);
    }
    if (arg === '--verbose') {
      options.verbose = true;
      continue;
    }

    const match = arg.match(/^--(\w+)=(.+)$/);
    if (match) {
      const [, key, value] = match;
      options[key] = value;
    }
  }

  return options;
}

/**
 * 加载数据集
 */
async function loadDataset(datasetName) {
  const datasetPath = DATASETS[datasetName];
  if (!datasetPath) {
    throw new Error(`Unknown dataset: ${datasetName}`);
  }

  try {
    // 尝试加载 dataset-meta.json
    const metaPath = path.join(datasetPath, 'dataset-meta.json');
    const meta = JSON.parse(await fs.readFile(metaPath, 'utf-8'));
    
    // 加载测试样本
    const samplesPath = path.join(datasetPath, 'samples.json');
    const samples = JSON.parse(await fs.readFile(samplesPath, 'utf-8'));
    
    return {
      type: datasetName,
      meta,
      samples
    };
  } catch (err) {
    // 如果正式数据集不存在，生成测试数据
    console.log(`   Dataset ${datasetName} not found, generating test data...`);
    return generateTestDataset(datasetName);
  }
}

/**
 * 生成测试数据集
 */
function generateTestDataset(type) {
  const generateAIChat = () => {
    const base = `User: Hello, how are you?
Assistant: I'm doing well, thank you for asking! How can I help you today?
User: I need help with my code.
Assistant: I'd be happy to help. What programming language are you using?
User: JavaScript.
Assistant: Great! What's the issue you're facing?`;

    const target = `User: Hello, how are you?
Assistant: I'm doing well, thank you for asking! How can I help you today?
User: I need help with my code.
Assistant: I'd be happy to help. What programming language are you using?
User: JavaScript.
Assistant: Great! What's the issue you're facing?
User: I'm having trouble with async/await.
Assistant: I see. async/await can be tricky at first. The key is understanding that async functions return Promises. Would you like me to explain with an example?`;

    return { base, target };
  };

  const generateCodeEvolution = () => {
    const base = `function calculateSum(arr) {
  var sum = 0;
  for (var i = 0; i < arr.length; i++) {
    sum += arr[i];
  }
  return sum;
}`;

    const target = `function calculateSum(arr) {
  if (!Array.isArray(arr)) {
    throw new TypeError('Expected an array');
  }
  return arr.reduce((sum, val) => sum + val, 0);
}`;

    return { base, target };
  };

  const generateDocVersions = () => {
    const base = `# API Documentation

## Authentication
Use API keys to authenticate requests.

## Endpoints
GET /api/v1/users
POST /api/v1/users`;

    const target = `# API Documentation v2

## Authentication
Use OAuth 2.0 or API keys to authenticate requests.
API keys should be passed in the Authorization header.

## Endpoints
GET /api/v2/users
POST /api/v2/users
PUT /api/v2/users/:id
DELETE /api/v2/users/:id

## Rate Limiting
100 requests per minute per API key.`;

    return { base, target };
  };

  const generateExtremeBoundary = () => {
    // 生成1MB测试数据（而非10GB，便于测试）
    const base = 'A'.repeat(1024 * 1024);
    const target = 'A'.repeat(512 * 1024) + 'B'.repeat(512 * 1024);
    return { base, target };
  };

  const generators = {
    'ai-chat': generateAIChat,
    'code-evolution': generateCodeEvolution,
    'doc-versions': generateDocVersions,
    'extreme-boundary': generateExtremeBoundary
  };

  const generator = generators[type] || generateAIChat;
  const data = generator();
  
  return {
    type,
    meta: { name: `${type}-test`, type, size: 'test' },
    samples: [{ name: 'test-sample', ...data }]
  };
}

/**
 * 获取要测试的算法
 */
function getAlgorithms(algoSpec) {
  if (algoSpec === 'all') {
    return Object.values(ALGORITHMS);
  }
  
  const names = algoSpec.split(',').map(s => s.trim());
  return names.map(name => {
    const adapter = ALGORITHMS[name];
    if (!adapter) {
      throw new Error(`Unknown algorithm: ${name}`);
    }
    return adapter;
  });
}

/**
 * 主函数
 */
async function main() {
  const options = parseArgs();
  
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║           Hajimi-Bench 算法角斗场 v${VERSION}               ║
╚══════════════════════════════════════════════════════════════╝
`);

  if (options.verbose) {
    console.log('Options:', options);
  }

  // 加载数据集
  console.log(`📦 Loading dataset: ${options.dataset}...`);
  const dataset = await loadDataset(options.dataset);
  console.log(`   Found ${dataset.samples.length} test samples\n`);

  // 获取算法
  const algorithms = getAlgorithms(options.algorithms);
  console.log(`🔧 Algorithms: ${algorithms.map(a => a.getName()).join(', ')}\n`);

  // 运行测试
  console.log('⚔️  Running benchmark...\n');
  
  const allResults = [];
  
  for (const sample of dataset.samples) {
    if (options.verbose) {
      console.log(`  Testing sample: ${sample.name || 'unnamed'}`);
    }
    
    const base = Buffer.from(sample.base);
    const target = Buffer.from(sample.target);
    
    const results = await batchScore(algorithms, {
      base,
      target,
      type: options.dataset
    });
    
    allResults.push(...results);
  }

  // 聚合结果（按算法平均）
  const aggregated = aggregateResults(allResults);

  // 生成报告
  console.log('\n📊 Generating report...\n');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  
  if (options.output === 'console') {
    const report = await generateRankingReport(aggregated, options.dataset);
    console.log(report);
  } else if (options.output === 'json') {
    const reportPath = path.join(__dirname, '../../../reports', `benchmark-${options.dataset}-${timestamp}.json`);
    await fs.writeFile(reportPath, JSON.stringify(aggregated, null, 2));
    console.log(`JSON report saved to: ${reportPath}`);
  } else if (options.output === 'html') {
    const reportPath = path.join(__dirname, '../../../reports', `benchmark-${options.dataset}-${timestamp}.html`);
    await generateHTMLReport(aggregated, options.dataset, reportPath);
    console.log(`HTML report saved to: ${reportPath}`);
  }

  console.log('\n✅ Benchmark complete!\n');
}

/**
 * 聚合结果（按算法平均）
 */
function aggregateResults(results) {
  const grouped = {};
  
  for (const r of results) {
    if (!grouped[r.algorithm]) {
      grouped[r.algorithm] = [];
    }
    grouped[r.algorithm].push(r);
  }
  
  return Object.entries(grouped).map(([algo, items]) => {
    const avgScore = items.reduce((s, i) => s + i.overallScore, 0) / items.length;
    const avgCompressionRatio = items.reduce((s, i) => s + i.scores.compressionRatio, 0) / items.length;
    const avgSpeed = items.reduce((s, i) => s + i.scores.compressionSpeed, 0) / items.length;
    const avgMemory = items.reduce((s, i) => s + i.scores.memoryEfficiency, 0) / items.length;
    
    // 取第一个作为模板，更新平均值
    const template = items[0];
    return {
      ...template,
      overallScore: avgScore,
      scores: {
        ...template.scores,
        compressionRatio: avgCompressionRatio,
        compressionSpeed: avgSpeed,
        memoryEfficiency: avgMemory
      }
    };
  });
}

// 运行
main().catch(err => {
  console.error('Error:', err.message);
  console.error(err.stack);
  process.exit(1);
});
