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
      await fs.rm(tempDir, { recursive: true }).catch(() => {});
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
      await fs.rm(tempDir, { recursive: true }).catch(() => {});
    }
  }

  /**
   * 降级方案：使用 suffix array 近似算法
   * 注意：这是简化版，非完整 bsdiff 算法
   */
  _fallbackCompress(base, target) {
    const startTime = Date.now();
    
    // 使用简单的后缀数组近似
    // 实际 bsdiff 使用更复杂的后缀排序 + bzip2
    const ctrl = [];
    const diff = [];
    const extra = [];
    
    let oldPos = 0;
    let newPos = 0;
    
    // 简化的贪心匹配
    while (newPos < target.length) {
      let bestLen = 0;
      let bestPos = -1;
      
      // 寻找最长匹配 (简化版，实际应使用 suffix array)
      const searchWindow = Math.min(oldPos + 1024, base.length);
      for (let i = oldPos; i < searchWindow; i++) {
        let len = 0;
        while (len < 32 && 
               i + len < base.length && 
               newPos + len < target.length &&
               base[i + len] === target[newPos + len]) {
          len++;
        }
        if (len > bestLen) {
          bestLen = len;
          bestPos = i;
        }
      }
      
      if (bestLen >= 8) {
        // 找到匹配
        const addLen = bestPos - oldPos;
        if (addLen > 0) {
          // 添加 diff 数据
          for (let i = 0; i < addLen && newPos + i < target.length; i++) {
            diff.push(target[newPos + i] ^ (oldPos + i < base.length ? base[oldPos + i] : 0));
          }
        }
        
        ctrl.push({ add: addLen, copy: bestLen, seek: bestPos });
        oldPos = bestPos + bestLen;
        newPos += Math.max(bestLen, addLen);
      } else {
        // 无匹配，添加到 extra
        extra.push(target[newPos]);
        newPos++;
        ctrl.push({ add: 0, copy: 0, seek: 0 });
      }
    }

    // 使用 deflate 压缩控制块和数据
    const zlib = require('zlib');
    const ctrlBuf = zlib.deflateSync(Buffer.from(JSON.stringify(ctrl)));
    const diffBuf = zlib.deflateSync(Buffer.from(diff));
    const extraBuf = zlib.deflateSync(Buffer.from(extra));

    const compressTime = Date.now() - startTime;

    const header = Buffer.from(JSON.stringify({
      algo: this.name,
      version: this.version + '-fallback',
      baseHash: crypto.createHash('sha256').update(base).digest('hex'),
      targetHash: crypto.createHash('sha256').update(target).digest('hex'),
      timestamp: Date.now(),
      compressTime,
      fallback: true,
      ctrlLen: ctrlBuf.length,
      diffLen: diffBuf.length
    }));

    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32BE(header.length);

    return Buffer.concat([headerLen, header, ctrlBuf, diffBuf, extraBuf]);
  }

  _fallbackDecompress(base, delta) {
    const zlib = require('zlib');
    
    const headerLen = delta.readUInt32BE(0);
    const header = JSON.parse(delta.slice(4, 4 + headerLen).toString());
    
    let pos = 4 + headerLen;
    const ctrlBuf = delta.slice(pos, pos + header.ctrlLen);
    pos += header.ctrlLen;
    const diffBuf = delta.slice(pos, pos + header.diffLen);
    pos += header.diffLen;
    const extraBuf = delta.slice(pos);

    const ctrl = JSON.parse(zlib.inflateSync(ctrlBuf).toString());
    const diff = zlib.inflateSync(diffBuf);
    const extra = zlib.inflateSync(extraBuf);

    const target = [];
    let oldPos = 0;
    let diffPos = 0;
    let extraPos = 0;

    for (const c of ctrl) {
      // 添加 diff 部分
      for (let i = 0; i < c.add && diffPos < diff.length; i++) {
        target.push((base[oldPos] || 0) ^ diff[diffPos++]);
        oldPos++;
      }
      
      // 复制匹配部分
      for (let i = 0; i < c.copy; i++) {
        target.push(base[c.seek + i]);
      }
      oldPos += c.copy;
      
      // 添加 extra 部分
      if (c.add === 0 && c.copy === 0) {
        target.push(extra[extraPos++]);
      }
    }

    const result = Buffer.from(target);
    
    const computedHash = crypto.createHash('sha256').update(result).digest('hex');
    if (computedHash !== header.targetHash) {
      throw new Error('Decompression failed: SHA256 mismatch');
    }

    return result;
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
