/**
 * Zstd 适配器
 * 调用系统 zstd 命令行工具
 */

const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

class ZstdAdapter {
  constructor(compressionLevel = 3) {
    this.name = 'zstd';
    this.version = '1.5.5';
    this.compressionLevel = compressionLevel;
  }

  getName() {
    return this.name;
  }

  getVersion() {
    return this.version;
  }

  /**
   * 检查 zstd 是否可用
   */
  async _checkZstd() {
    return new Promise((resolve) => {
      const proc = spawn('zstd', ['--version']);
      proc.on('error', () => resolve(false));
      proc.on('exit', (code) => resolve(code === 0));
    });
  }

  /**
   * 使用 zstd 进行差分压缩
   * 策略：先对 target 进行压缩，然后与 base 比较
   * 实际上 zstd 不支持直接差分，这里模拟通用压缩
   */
  async compress(base, target) {
    const isAvailable = await this._checkZstd();
    if (!isAvailable) {
      // 降级：使用 Node.js zlib 模拟
      return this._fallbackCompress(base, target);
    }

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zstd-'));
    const targetFile = path.join(tempDir, 'target');
    const outputFile = path.join(tempDir, 'output.zst');

    try {
      await fs.writeFile(targetFile, target);

      const startTime = Date.now();
      
      await new Promise((resolve, reject) => {
        const proc = spawn('zstd', [
          '-', 
          `-${this.compressionLevel}`,
          '-o', outputFile
        ]);
        
        proc.stdin.write(target);
        proc.stdin.end();
        
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`zstd exited with code ${code}`));
        });
      });

      const compressed = await fs.readFile(outputFile);
      const compressTime = Date.now() - startTime;

      // 包装头信息
      const header = Buffer.from(JSON.stringify({
        algo: this.name,
        version: this.version,
        baseHash: crypto.createHash('sha256').update(base).digest('hex'),
        targetHash: crypto.createHash('sha256').update(target).digest('hex'),
        level: this.compressionLevel,
        timestamp: Date.now(),
        compressTime
      }));

      const headerLen = Buffer.alloc(4);
      headerLen.writeUInt32BE(header.length);

      return Buffer.concat([headerLen, header, compressed]);
    } finally {
      // 清理临时文件
      await fs.rm(tempDir, { recursive: true }).catch(err => {
        if (process.env.BENCH_VERBOSE) {
          console.error(`[WARN] 清理临时目录失败: ${tempDir}`, err.message);
        }
      });
    }
  }

  async decompress(base, delta) {
    const isAvailable = await this._checkZstd();
    if (!isAvailable) {
      return this._fallbackDecompress(base, delta);
    }

    // 解析头
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());

    if (header.algo !== this.name) {
      throw new Error(`Algorithm mismatch: expected ${this.name}, got ${header.algo}`);
    }

    const compressed = delta.slice(4 + headerLen);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zstd-'));
    const inputFile = path.join(tempDir, 'input.zst');
    const outputFile = path.join(tempDir, 'output');

    try {
      await fs.writeFile(inputFile, compressed);

      await new Promise((resolve, reject) => {
        const proc = spawn('zstd', ['-d', inputFile, '-o', outputFile]);
        proc.on('error', reject);
        proc.on('exit', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`zstd decompress exited with code ${code}`));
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
   * 降级方案：使用 Node.js 内置 zlib
   */
  _fallbackCompress(base, target) {
    const zlib = require('zlib');
    const startTime = Date.now();
    
    const compressed = zlib.deflateSync(target, { level: this.compressionLevel });
    const compressTime = Date.now() - startTime;

    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version + '-fallback',
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      level: this.compressionLevel,
      timestamp: Date.now(),
      compressTime,
      fallback: true
    }));

    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);

    return Buffer.concat([headerLen, header, compressed]);
  }

  _fallbackDecompress(base, delta) {
    const zlib = require('zlib');
    
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());
    const compressed = delta.slice(4 + headerLen);

    const target = zlib.inflateSync(compressed);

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
      maxFileSize: Infinity,
      externalDeps: true
    };
  }
}

module.exports = new ZstdAdapter();
