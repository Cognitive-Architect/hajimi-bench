/**
 * 适配器可用性检查
 * ADPT-FUNC-001 ~ 004
 */

const hajimiAdapter = require('../../src/bench/adapters/hajimi-adapter');
const zstdAdapter = require('../../src/bench/adapters/zstd-adapter');
const xdelta3Adapter = require('../../src/bench/adapters/xdelta3-adapter');
const bsdiffAdapter = require('../../src/bench/adapters/bsdiff-adapter');

const TESTS = [
  { adapter: zstdAdapter, expectedName: 'zstd' },
  { adapter: xdelta3Adapter, expectedName: 'xdelta3' },
  { adapter: bsdiffAdapter, expectedName: 'bsdiff' },
  { adapter: hajimiAdapter, expectedName: 'hajimi-diff' }
];

function runChecks() {
  let passed = 0;
  let failed = 0;
  
  for (const test of TESTS) {
    const name = test.adapter.getName();
    const version = test.adapter.getVersion();
    
    if (name === test.expectedName) {
      console.log(`✓ ${name} v${version}`);
      passed++;
    } else {
      console.log(`✗ Expected ${test.expectedName}, got ${name}`);
      failed++;
    }
  }
  
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

runChecks();
