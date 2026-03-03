/**
 * Xdelta3 适配器
 * 调用系统 xdelta3 命令行工具
 */

const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

class Xdelta3Adapter {
  constructor() {
    this.name = 'xdelta3';
    this.version = '3.1.0';
  }

  getName() {
    return this.name;
  }

  getVersion() {
    return this.version;
  }

  /**
   * 检查 xdelta3 是否可用
   */
  async _checkXdelta3() {
    return new Promise((resolve) => {
      const proc = spawn('xdelta3', ['--version']);
      proc.on('error', () => resolve(false));
      proc.on('exit', (code) => resolve(code === 0 || code === 1));
    });
  }

  /**
   * Xdelta3 支持真正的差分压缩
   */
  async compress(base, target) {
    const isAvailable = await this._checkXdelta3();
    if (!isAvailable) {
      return this._fallbackCompress(base, target);
    }

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xdelta3-'));
    const baseFile = path.join(tempDir, 'base');
    const targetFile = path.join(tempDir, 'target');
    const deltaFile = path.join(tempDir, 'delta');

    try {
      await fs.writeFile(baseFile, base);
      await fs.writeFile(targetFile, target);

      const startTime = Date.now();
      
      await new Promise((resolve, reject) => {
        const proc = spawn('xdelta3', [
          '-f', // 强制覆盖
          '-s', baseFile, // 源文件
          targetFile, // 输入文件
          deltaFile // 输出文件
        ]);
        
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`xdelta3 exited with code ${code}`));
        });
      });

      const delta = await fs.readFile(deltaFile);
      const compressTime = Date.now() - startTime;

      // 包装头信息
      const header = Buffer.from(JSON.stringify({
        algo: this.name,
        version: this.version,
        baseHash: crypto.createHash('sha256').update(base).digest('hex'),
        targetHash: crypto.createHash('sha256').update(target).digest('hex'),
        timestamp: Date.now(),
        compressTime,
        isDelta: true
      }));

      const headerLen = Buffer.alloc(4);
      headerLen.writeUInt32BE(header.length);

      return Buffer.concat([headerLen, header, delta]);
    } finally {
      await fs.rm(tempDir, { recursive: true }).catch(err => {
      if (process.env.BENCH_VERBOSE) {
        console.error(`[WARN] 清理临时目录失败: ${tempDir}`, err.message);
      }
    });
    }
  }

  async decompress(base, delta) {
    const isAvailable = await this._checkXdelta3();
    if (!isAvailable) {
      return this._fallbackDecompress(base, delta);
    }

    // 解析头
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());

    if (header.algo !== this.name) {
      throw new Error(`Algorithm mismatch: expected ${this.name}, got ${header.algo}`);
    }

    const deltaData = delta.slice(4 + headerLen);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xdelta3-'));
    const baseFile = path.join(tempDir, 'base');
    const deltaFile = path.join(tempDir, 'delta');
    const outputFile = path.join(tempDir, 'output');

    try {
      await fs.writeFile(baseFile, base);
      await fs.writeFile(deltaFile, deltaData);

      await new Promise((resolve, reject) => {
        const proc = spawn('xdelta3', [
          '-f',
          '-d', // 解码模式
          '-s', baseFile,
          deltaFile,
          outputFile
        ]);
        
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`xdelta3 decompress exited with code ${code}`));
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
   * 降级方案：使用简单的差分算法
   */
  _fallbackCompress(base, target) {
    // 简单的 RLE + XOR 差分
    const startTime = Date.now();
    
    const minLen = Math.min(base.length, target.length);
    const diff = Buffer.alloc(target.length);
    
    // XOR 差分
    for (let i = 0; i < minLen; i++) {
      diff[i] = target[i] ^ base[i];
    }
    
    // 剩余部分直接复制
    if (target.length > base.length) {
      target.copy(diff, base.length, base.length);
    }

    const compressTime = Date.now() - startTime;

    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version + '-fallback',
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      timestamp: Date.now(),
      compressTime,
      fallback: true,
      targetLen: target.length
    }));

    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);

    return Buffer.concat([headerLen, header, diff]);
  }

  _fallbackDecompress(base, delta) {
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());
    const diff = delta.slice(4 + headerLen);

    const targetLen = header.targetLen || Math.max(base.length, diff.length);
    const target = Buffer.alloc(targetLen);

    const minLen = Math.min(base.length, diff.length);
    
    // XOR 还原
    for (let i = 0; i < minLen; i++) {
      target[i] = base[i] ^ diff[i];
    }

    // 复制剩余部分
    if (diff.length > base.length) {
      diff.copy(target, base.length, base.length);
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
      maxFileSize: 2 * 1024 * 1024 * 1024, // 2GB (xdelta3 内存限制)
      externalDeps: true
    };
  }
}

module.exports = new Xdelta3Adapter();
