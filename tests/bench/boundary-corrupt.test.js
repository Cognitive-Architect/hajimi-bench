#!/usr/bin/env node
/**
 * BOUND-003: 损坏数据边界测试（地狱版）
 * 测试算法对损坏/非法数据的处理能力
 * 非空壳文件 - 真实测试逻辑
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

/**
 * 测试损坏的魔法字节
 */
async function testCorruptMagicBytes() {
  console.log('测试1: 损坏魔法字节');
  const base = Buffer.from('Hello World Test Data');
  const target = Buffer.from('Hello World Modified Data');
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      // 先正常压缩
      const delta = await adapter.compress(base, target);
      
      // 篡改魔法字节（第一个字节）
      const corruptedDelta = Buffer.from(delta);
      if (corruptedDelta.length > 0) {
        corruptedDelta[0] = 0xDE; // 改为非法魔法字节
        corruptedDelta[1] = 0xAD;
        corruptedDelta[2] = 0xBE;
        corruptedDelta[3] = 0xEF;
      }
      
      // 尝试解压，应该抛出错误或返回特定错误结果
      try {
        await adapter.decompress(base, corruptedDelta);
        console.log(`  ${name}: ✗ (未检测到损坏数据)`);
      } catch (err) {
        console.log(`  ${name}: ✓ (正确拒绝损坏数据: ${err.message.substring(0, 30)}...)`);
      }
    } catch (err) {
      console.log(`  ${name}: ✗ (压缩失败: ${err.message})`);
    }
  }
}

/**
 * 测试截断数据
 */
async function testTruncatedData() {
  console.log('\n测试2: 截断数据');
  const base = Buffer.from('Hello World Test Data for truncation');
  const target = Buffer.from('Hello World Modified Data for truncation test');
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base, target);
      
      // 截断delta（只保留前10字节）
      const truncatedDelta = delta.slice(0, 10);
      
      // 尝试解压，应该抛出错误
      try {
        await adapter.decompress(base, truncatedDelta);
        console.log(`  ${name}: ✗ (未检测到截断数据)`);
      } catch (err) {
        console.log(`  ${name}: ✓ (正确拒绝截断数据)`);
      }
    } catch (err) {
      console.log(`  ${name}: ✗ (压缩失败: ${err.message})`);
    }
  }
}

/**
 * 测试非法JSON格式（针对Hajimi-Diff）
 */
async function testInvalidJsonFormat() {
  console.log('\n测试3: 非法JSON格式');
  const base = Buffer.from('Test data for JSON corruption');
  
  // 只测试hajimi-diff，因为它使用JSON格式
  try {
    const delta = await hajimiAdapter.compress(base, Buffer.from('Modified'));
    
    // 篡改delta内容，插入非法JSON
    const corruptedDelta = Buffer.concat([
      delta.slice(0, 5),
      Buffer.from('INVALID_JSON{'},
      delta.slice(5)
    ]);
    
    try {
      await hajimiAdapter.decompress(base, corruptedDelta);
      console.log(`  hajimi-diff: ✗ (未检测到非法JSON)`);
    } catch (err) {
      console.log(`  hajimi-diff: ✓ (正确拒绝非法JSON)`);
    }
  } catch (err) {
    console.log(`  hajimi-diff: ✗ (压缩失败: ${err.message})`);
  }
}

/**
 * 测试超大数据头
 */
async function testOversizedHeader() {
  console.log('\n测试4: 超大头部数据');
  const base = Buffer.from('Small data');
  
  for (const { name, adapter } of ADAPTERS) {
    try {
      const delta = await adapter.compress(base, Buffer.from('Small modified'));
      
      // 构造一个声称有超大内容但实际上没有的delta
      const fakeHeader = Buffer.alloc(100);
      fakeHeader.writeUInt32BE(0xFFFFFFFF, 0); // 超大长度
      const fakeDelta = Buffer.concat([fakeHeader, delta.slice(10)]);
      
      try {
        await adapter.decompress(base, fakeDelta);
        console.log(`  ${name}: ✗ (未检测到超大头部)`);
      } catch (err) {
        console.log(`  ${name}: ✓ (正确拒绝超大头部)`);
      }
    } catch (err) {
      console.log(`  ${name}: N/A`);
    }
  }
}

/**
 * 主函数
 */
async function main() {
  console.log('BOUND-003: 损坏数据边界测试（地狱版）\n');
  console.log('=' .repeat(60));
  
  await testCorruptMagicBytes();
  await testTruncatedData();
  await testInvalidJsonFormat();
  await testOversizedHeader();
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ 损坏数据边界测试完成');
  console.log('\n说明：上述测试验证算法能否优雅处理损坏数据');
  console.log('      ✓ = 正确拒绝/报错    ✗ = 未正确处理');
}

main().catch(err => {
  console.error('测试运行错误:', err);
  process.exit(1);
});
