#!/usr/bin/env node
/**
 * BOUND-004: 随机数据边界测试
 * 测试算法对随机数据的压缩率和正确性
 */

const hajimiAdapter = require('../../src/bench/adapters/hajimi-adapter');
const zstdAdapter = require('../../src/bench/adapters/zstd-adapter');
const xdelta3Adapter = require('../../src/bench/adapters/xdelta3-adapter');
const bsdiffAdapter = require('../../src/bench/adapters/bsdiff-adapter');
const crypto = require('crypto');

const ADAPTERS = [
  { name: 'hajimi-diff', adapter: hajimiAdapter },
  { name: 'zstd', adapter: zstdAdapter },
  { name: 'xdelta3', adapter: xdelta3Adapter },
  { name: 'bsdiff', adapter: bsdiffAdapter }
];

function generateRandomBuffer(size, seed) {
  const buf = Buffer.alloc(size);
  let state = seed;
  for (let i = 0; i < size; i++) {
    // 简单的LCG随机数生成器
    state = (state * 1103515245 + 12345) & 0x7FFFFFFF;
    buf[i] = state % 256;
  }
  return buf;
}

async function testRandomData() {
  console.log('BOUND-004: 随机数据边界测试\n');
  
  const sizes = [1024, 10240, 102400]; // 1KB, 10KB, 100KB
  
  for (const size of sizes) {
    console.log(`测试: ${(size / 1024).toFixed(0)}KB 随机数据`);
    
    const base = generateRandomBuffer(size, 12345);
    const target = generateRandomBuffer(size, 54321);
    
    for (const { name, adapter } of ADAPTERS) {
      try {
        const delta = await adapter.compress(base, target);
        const decompressed = await adapter.decompress(base, delta);
        const match = decompressed.equals(target);
        const ratio = (1 - delta.length / target.length) * 100;
        console.log(`  ${name}: SHA256=${match ? '✓' : '✗'}, 压缩率=${ratio.toFixed(1)}%`);
      } catch (err) {
        console.log(`  ${name}: ✗ (${err.message})`);
      }
    }
    console.log();
  }
  
  console.log('✅ 随机数据边界测试完成');
}

testRandomData().catch(console.error);
