#!/usr/bin/env node
/**
 * BOUND-003: 二进制数据边界测试
 * 测试算法对二进制数据（含null字节、控制字符）的处理能力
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

async function testBinaryData() {
  console.log('BOUND-003: 二进制数据边界测试\n');
  
  // 测试用例1: 含null字节
  const base1 = Buffer.from([0x00, 0x01, 0x02, 0x00, 0x03]);
  const target1 = Buffer.from([0x00, 0xFF, 0x02, 0x00, 0x04]);
  
  console.log('测试1: 含null字节');
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base1, target1);
      const decompressed = await adapter.decompress(base1, delta);
      const match = decompressed.equals(target1);
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
  
  // 测试用例2: 全0xff
  const base2 = Buffer.alloc(100, 0xFF);
  const target2 = Buffer.alloc(100, 0x00);
  
  console.log('\n测试2: 全0xFF/全0x00');
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base2, target2);
      const decompressed = await adapter.decompress(base2, delta);
      const match = decompressed.equals(target2);
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
  
  // 测试用例3: 控制字符
  const base3 = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05]);
  const target3 = Buffer.from([0x00, 0x1F, 0x02, 0x7F, 0x04, 0xFF]);
  
  console.log('\n测试3: 控制字符(0x1F, 0x7F)');
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base3, target3);
      const decompressed = await adapter.decompress(base3, delta);
      const match = decompressed.equals(target3);
      console.log(`  ${name}: ${match ? '✓' : '✗'}`);
    } catch (err) {
      console.log(`  ${name}: ✗ (${err.message})`);
    }
  }
  
  console.log('\n✅ 二进制数据边界测试完成');
}

testBinaryData().catch(console.error);
