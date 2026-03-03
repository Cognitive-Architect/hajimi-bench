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
    
    // R-006修复：检测delta膨胀，如果delta比target还大，退化为原始存储
    if (deltaPayload.length > target.length) {
      // 退化模式：直接存储原始target
      const header = Buffer.from(JSON.stringify({
        algo: this.name,
        version: this.version,
        baseHash: crypto.createHash('sha256').update(base).digest('hex'),
        targetHash: crypto.createHash('sha256').update(target).digest('hex'),
        timestamp: Date.now(),
        compressTime,
        degraded: true // 标记为退化模式
      }));
      
      const headerLen = Buffer.alloc(4);
      headerLen.writeUInt32BE(header.length);
      
      // 退化模式格式：[headerLen(4)][header][target]
      return Buffer.concat([Buffer.from([0xFF]), headerLen, header, target]);
    }
    
    // 正常delta模式
    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version,
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      timestamp: Date.now(),
      compressTime,
      degraded: false
    }));
    
    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);
    
    return Buffer.concat([Buffer.from([0x00]), headerLen, header, deltaPayload]);
  }

  async decompress(base, delta) {
    // 检测退化标记
    const isDegraded = delta[0] === 0xFF;
    
    // 解析delta头
    const headerLen = delta.readUInt32BE(1);
    const header = JSON.parse(delta.slice(5, 5 + headerLen).toString());
    
    if (header.algo !== this.name) {
      throw new Error(`Algorithm mismatch: expected ${this.name}, got ${header.algo}`);
    }
    
    // R-006修复：退化模式直接返回原始数据
    if (isDegraded || header.degraded) {
      const target = delta.slice(5 + headerLen);
      const computedHash = crypto.createHash('sha256').update(target).digest('hex');
      if (computedHash !== header.targetHash) {
        throw new Error('Decompression failed: SHA256 mismatch (degraded mode)');
      }
      return target;
    }
    
    // 正常diff解压
    const deltaPayload = delta.slice(5 + headerLen);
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
