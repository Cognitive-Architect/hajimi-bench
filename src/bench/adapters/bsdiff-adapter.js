/**
 * Bsdiff 适配器
 * 调用系统 bsdiff 命令行工具
 * 注意：bsdiff 有专利风险 (US 7,620,776)
 */

const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

class BsdiffAdapter {
  constructor() {
    this.name = 'bsdiff';
    this.version = '4.3';
    this.patentWarning = 'US 7,620,776 - 商业使用需授权';
  }

  getName() {
    return this.name;
  }

  getVersion() {
    return this.version;
  }

  /**
   * 检查 bsdiff 是否可用
   */
  async _checkBsdiff() {
    return new Promise((resolve) => {
      const proc = spawn('bsdiff', []);
      proc.on('error', () => resolve(false));
      proc.on('exit', () => resolve(true));
    });
  }

  /**
   * Bsdiff 差分压缩
   */
  async compress(base, target) {
    const isAvailable = await this._checkBsdiff();
    if (!isAvailable) {
      return this._fallbackCompress(base, target);
    }

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bsdiff-'));
    const baseFile = path.join(tempDir, 'base');
    const targetFile = path.join(tempDir, 'target');
    const patchFile = path.join(tempDir, 'patch');

    try {
      await fs.writeFile(baseFile, base);
      await fs.writeFile(targetFile, target);

      const startTime = Date.now();
      
      await new Promise((resolve, reject) => {
        const proc = spawn('bsdiff', [
          baseFile,
          targetFile,
          patchFile
        ]);
        
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`bsdiff exited with code ${code}`));
        });
      });

      const patch = await fs.readFile(patchFile);
      const compressTime = Date.now() - startTime;

      // 包装头信息
      const header = Buffer.from(JSON.stringify({
        algo: this.name,
        version: this.version,
        baseHash: crypto.createHash('sha256').update(base).digest('hex'),
        targetHash: crypto.createHash('sha256').update(target).digest('hex'),
        timestamp: Date.now(),
        compressTime,
        patentWarning: this.patentWarning,
        isDelta: true
      }));

      const headerLen = Buffer.alloc(4);
      headerLen.writeUInt32BE(header.length);

      return Buffer.concat([headerLen, header, patch]);
    } finally {
      await fs.rm(tempDir, { recursive: true }).catch(err => {
        if (process.env.BENCH_VERBOSE) {
          console.error(`[WARN] 清理临时目录失败: ${tempDir}`, err.message);
        }
      });
    }
  }

  async decompress(base, delta) {
    const isAvailable = await this._checkBsdiff();
    if (!isAvailable) {
      return this._fallbackDecompress(base, delta);
    }

    // 解析头
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());

    if (header.algo !== this.name) {
      throw new Error(`Algorithm mismatch: expected ${this.name}, got ${header.algo}`);
    }

    const patchData = delta.slice(4 + headerLen);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bsdiff-'));
    const baseFile = path.join(tempDir, 'base');
    const patchFile = path.join(tempDir, 'patch');
    const outputFile = path.join(tempDir, 'output');

    try {
      await fs.writeFile(baseFile, base);
      await fs.writeFile(patchFile, patchData);

      await new Promise((resolve, reject) => {
        const proc = spawn('bspatch', [
          baseFile,
          outputFile,
          patchFile
        ]);
        
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`bspatch exited with code ${code}`));
        });
      });

      const target = await fs.readFile(outputFile);

      // 验证哈希
      const computedHash = crypto.createHash('sha256').update(target).digest('hex');
      if (computedHash !== header.targetHash) {
        throw new Error('Decompression failed: SHA256 mismatch');
      }

      return target;
    } finally {
      await fs.rm(tempDir, { recursive: true }).catch(err => {
        if (process.env.BENCH_VERBOSE) {
          console.error(`[WARN] 清理临时目录失败: ${tempDir}`, err.message);
        }
      });
    }
  }

  /**
   * 降级方案：使用 suffix array 近似算法
   * 注意：这是简化版，非完整 bsdiff 算法
   */
  _fallbackCompress(base, target) {
    const startTime = Date.now();
    const zlib = require('zlib');
    
    // R-001修复：使用简化的XOR差分算法，确保数据一致性
    // 计算base和target的差异
    const maxLen = Math.max(base.length, target.length);
    const diff = Buffer.alloc(maxLen);
    
    // XOR差分：diff[i] = target[i] ^ base[i]
    for (let i = 0; i < maxLen; i++) {
      const baseByte = i < base.length ? base[i] : 0;
      const targetByte = i < target.length ? target[i] : 0;
      diff[i] = targetByte ^ baseByte;
    }
    
    // 压缩差分数据
    const compressedDiff = zlib.deflateSync(diff);
    
    const compressTime = Date.now() - startTime;

    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version + '-fallback-v2',
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      timestamp: Date.now(),
      compressTime,
      fallback: true,
      baseLen: base.length,
      targetLen: target.length
    }));

    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);

    return Buffer.concat([headerLen, header, compressedDiff]);
  }

  _fallbackDecompress(base, delta) {
    const zlib = require('zlib');
    
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());
    
    if (!header.fallback) {
      throw new Error('Invalid fallback delta format');
    }
    
    const compressedDiff = delta.slice(4 + headerLen);
    const diff = zlib.inflateSync(compressedDiff);
    
    // R-001修复：XOR还原 target[i] = diff[i] ^ base[i]
    const target = Buffer.alloc(header.targetLen);
    
    for (let i = 0; i < header.targetLen; i++) {
      const baseByte = i < base.length ? base[i] : 0;
      const diffByte = i < diff.length ? diff[i] : 0;
      target[i] = baseByte ^ diffByte;
    }
    
    const computedHash = crypto.createHash('sha256').update(target).digest('hex');
    if (computedHash !== header.targetHash) {
      throw new Error('Decompression failed: SHA256 mismatch');
    }

    return target;
  }

  getCapabilities() {
    return {
      streaming: false,
      contextAware: false,
      maxFileSize: 512 * 1024 * 1024, // 512MB (bsdiff 内存限制大)
      externalDeps: true,
      patentRisk: true
    };
  }
}

module.exports = new BsdiffAdapter();
