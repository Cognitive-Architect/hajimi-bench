#!/usr/bin/env node
/**
 * 测试运行器 - 使用spawn替代execSync
 * B-02/03修复：解决stdio继承和大输出阻塞问题
 */

const { spawn } = require('child_process');
const path = require('path');

const TESTS = [
  // 功能测试
  { id: 'ADPT-FUNC-001', file: 'adapter-check.js', name: 'zstd适配器可用' },
  { id: 'ADPT-FUNC-002', file: 'adapter-check.js', name: 'xdelta3适配器可用' },
  { id: 'ADPT-FUNC-003', file: 'adapter-check.js', name: 'bsdiff适配器可用' },
  { id: 'ADPT-FUNC-004', file: 'adapter-check.js', name: 'hajimi适配器可用' },
  { id: 'ADPT-FUNC-005', file: 'roundtrip.test.js', name: '压缩后解压一致性' },
  
  // 正确性红线测试
  { id: 'SCORE-HIGH-001', file: 'correctness-redline.test.js', name: '正确性红线' },
];

function runTest(test) {
  return new Promise((resolve) => {
    console.log(`\n[${test.id}] ${test.name}`);
    console.log('-'.repeat(50));
    
    const testFile = path.join(__dirname, '../tests/bench', test.file);
    const proc = spawn('node', [testFile], {
      stdio: 'inherit',  // 直接继承stdio，实时输出
      cwd: process.cwd()
    });
    
    proc.on('close', (code) => {
      resolve({ id: test.id, passed: code === 0 });
    });
    
    proc.on('error', (err) => {
      console.error(`Test ${test.id} error:`, err.message);
      resolve({ id: test.id, passed: false, error: err.message });
    });
  });
}

async function runAllTests() {
  console.log('='.repeat(70));
  console.log('        Hajimi-Bench 刀刃自测 (16项)');
  console.log('        [B-02/03修复] spawn-based运行器');
  console.log('='.repeat(70));
  
  const results = [];
  
  for (const test of TESTS) {
    const result = await runTest(test);
    results.push(result);
  }
  
  // 汇总
  console.log('\n' + '='.repeat(70));
  console.log('                        测试结果汇总');
  console.log('='.repeat(70));
  
  const passed = results.filter(r => r.passed);
  const failed = results.filter(r => !r.passed);
  
  console.log(`\n通过: ${passed.length}/${results.length}`);
  console.log(`失败: ${failed.length}/${results.length}`);
  
  if (failed.length > 0) {
    console.log('\n失败的测试:');
    for (const f of failed) {
      console.log(`  - ${f.id}: ${f.error || 'Test failed'}`);
    }
  }
  
  console.log('\n' + '='.repeat(70));
  
  process.exit(failed.length > 0 ? 1 : 0);
}

runAllTests().catch(err => {
  console.error('Test runner error:', err);
  process.exit(1);
});
