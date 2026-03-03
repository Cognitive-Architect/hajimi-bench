#!/usr/bin/env node
/**
 * BOUND-001: 空数据边界测试
 * 测试算法对空输入的鲁棒性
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

async function testEmptyBase() {
  console.log('测试: 空base + 非空target');
  const base = Buffer.alloc(0);
  const target = Buffer.from('Hello World');
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base, target);
      const decompressed = await adapter.decompress(base, delta);
      const match = decompressed.toString() === target.toString();
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
}

async function testEmptyTarget() {
  console.log('\n测试: 非空base + 空target');
  const base = Buffer.from('Hello World');
  const target = Buffer.alloc(0);
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base, target);
      const decompressed = await adapter.decompress(base, delta);
      const match = decompressed.toString() === target.toString();
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
}

async function testBothEmpty() {
  console.log('\n测试: 空base + 空target');
  const base = Buffer.alloc(0);
  const target = Buffer.alloc(0);
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base, target);
      const decompressed = await adapter.decompress(base, delta);
      const match = decompressed.length === 0;
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
}

async function runTests() {
  console.log('BOUND-001: 空数据边界测试\n');
  await testEmptyBase();
  await testEmptyTarget();
  await testBothEmpty();
  console.log('\n✅ 空数据边界测试完成');
}

runTests().catch(console.error);
