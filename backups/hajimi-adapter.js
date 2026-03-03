/**
 * Hajimi-Diff 适配器
 * 包装 patience-diff.js 算法
 */

const crypto = require('crypto');
const { diff, apply } = require('../../diff/patience-diff');

class HajimiAdapter {
  constructor() {
    this.name = 'hajimi-diff';
    this.version = '2.6.6';
  }

  getName() {
    return this.name;
  }

  getVersion() {
    return this.version;
  }

  async compress(base, target) {
    const startTime = Date.now();
    
    // 使用 patience diff 计算差异
    const edits = diff(base.toString('utf-8'), target.toString('utf-8'));
    
    // 序列化差异
    const deltaPayload = Buffer.from(JSON.stringify(edits));
    
    const compressTime = Date.now() - startTime;
    
    // 包装delta头信息
    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version,
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      timestamp: Date.now(),
      compressTime
    }));
    
    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);
    
    return Buffer.concat([headerLen, header, deltaPayload]);
  }

  async decompress(base, delta) {
    // 解析delta头
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());
    
    if (header.algo !== this.name) {
      throw new Error(`Algorithm mismatch: expected ${this.name}, got ${header.algo}`);
    }
    
    const deltaPayload = delta.slice(4 + headerLen);
    const edits = JSON.parse(deltaPayload.toString());
    
    // 应用差异还原target
    const target = apply(base.toString('utf-8'), edits);
    const targetBuf = Buffer.from(target);
    
    // 验证哈希
    const computedHash = crypto.createHash('sha256').update(targetBuf).digest('hex');
    if (computedHash !== header.targetHash) {
      throw new Error('Decompression failed: SHA256 mismatch');
    }
    
    return targetBuf;
  }

  getCapabilities() {
    return {
      streaming: true,
      contextAware: true,
      maxFileSize: 10 * 1024 * 1024 * 1024, // 10GB
      externalDeps: false
    };
  }
}

module.exports = new HajimiAdapter();
