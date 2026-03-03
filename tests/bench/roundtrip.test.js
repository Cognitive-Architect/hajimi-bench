/**
 * ADPT-FUNC-005: 压缩后解压一致性测试
 * SHA256(base+target) === SHA256(result)
 */

const hajimiAdapter = require('../../src/bench/adapters/hajimi-adapter');
const zstdAdapter = require('../../src/bench/adapters/zstd-adapter');
const xdelta3Adapter = require('../../src/bench/adapters/xdelta3-adapter');
const bsdiffAdapter = require('../../src/bench/adapters/bsdiff-adapter');

const crypto = require('crypto');

const TEST_CASES = [
  {
    name: 'simple-text',
    base: 'Hello, World!',
    target: 'Hello, Hajimi!'
  },
  {
    name: 'multi-line',
    base: 'Line 1\nLine 2\nLine 3',
    target: 'Line 1\nModified Line 2\nLine 3\nLine 4'
  },
  {
    name: 'code-block',
    base: `function add(a, b) {
  return a + b;
}`,
    target: `function add(a, b, c = 0) {
  return a + b + c;
}`
  }
];

async function testRoundtrip(adapter, testCase) {
  const base = Buffer.from(testCase.base);
  const target = Buffer.from(testCase.target);
  
  try {
    // 压缩
    const delta = await adapter.compress(base, target);
    
    // 解压
    const decompressed = await adapter.decompress(base, delta);
    
    // 验证一致性
    const originalHash = crypto.createHash('sha256').update(target).digest('hex');
    const decompressedHash = crypto.createHash('sha256').update(decompressed).digest('hex');
    
    if (originalHash !== decompressedHash) {
      return {
        passed: false,
        error: `SHA256 mismatch: ${originalHash} != ${decompressedHash}`
      };
    }
    
    return { passed: true };
  } catch (err) {
    return {
      passed: false,
      error: err.message
    };
  }
}

async function runTests() {
  console.log('ADPT-FUNC-005: Roundtrip Consistency Test\n');
  
  const adapters = [
    hajimiAdapter,
    zstdAdapter,
    xdelta3Adapter,
    bsdiffAdapter
  ];
  
  let totalPassed = 0;
  let totalFailed = 0;
  
  for (const adapter of adapters) {
    console.log(`Testing ${adapter.getName()}...`);
    
    for (const testCase of TEST_CASES) {
      const result = await testRoundtrip(adapter, testCase);
      
      if (result.passed) {
        console.log(`  ✓ ${testCase.name}`);
        totalPassed++;
      } else {
        console.log(`  ✗ ${testCase.name}: ${result.error}`);
        totalFailed++;
      }
    }
    console.log();
  }
  
  console.log(`Results: ${totalPassed} passed, ${totalFailed} failed`);
  process.exit(totalFailed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
