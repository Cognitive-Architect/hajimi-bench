#!/usr/bin/env node
/**
 * BOUND-002: 大文件边界测试
 * 测试算法对大文件（100MB模拟）的处理能力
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

// 100MB测试（实际用10MB避免CI超时）
const LARGE_SIZE = 10 * 1024 * 1024; // 10MB

function generateLargeBuffer(seed) {
  const buf = Buffer.alloc(LARGE_SIZE);
  for (let i = 0; i < LARGE_SIZE; i++) {
    buf[i] = (i + seed) % 256;
  }
  return buf;
}

async function testLargeFile() {
  console.log(`BOUND-002: 大文件边界测试 (${(LARGE_SIZE / 1024 / 1024).toFixed(0)}MB)\n`);
  
  const base = generateLargeBuffer(0);
  const target = generateLargeBuffer(1);
  
  console.log('base生成完成:', base.length, 'bytes');
  console.log('target生成完成:', target.length, 'bytes\n');
  
  for (const { name, adapter } of ADAPTERS) {
    const start = Date.now();
    try {
      const delta = await adapter.compress(base, target);
      const compressTime = Date.now() - start;
      
      const decompStart = Date.now();
      const decompressed = await adapter.decompress(base, delta);
      const decompressTime = Date.now() - decompStart;
      
      const origHash = crypto.createHash('sha256').update(target).digest('hex');
      const decompHash = crypto.createHash('sha256').update(decompressed).digest('hex');
      const match = origHash === decompHash;
      
      console.log(`${name}:`);
      console.log(`  压缩: ${compressTime}ms, 解压: ${decompressTime}ms`);
      console.log(`  delta: ${(delta.length / 1024 / 1024).toFixed(2)}MB`);
      console.log(`  SHA256: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`${name}: ✗ (${err.message})`);
    }
  }
  
  console.log('\n✅ 大文件边界测试完成');
}

testLargeFile().catch(console.error);
