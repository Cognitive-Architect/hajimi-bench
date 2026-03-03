#!/usr/bin/env node
/**
 * 生成10GB测试文件
 * 用于极端边界测试
 */

const fs = require('fs');
const path = require('path');

const TARGET_SIZE = 10 * 1024 * 1024 * 1024; // 10GB
const CHUNK_SIZE = 100 * 1024 * 1024; // 100MB chunks

function generateLargeFile(outputPath, size) {
  console.log(`Generating ${(size / 1024 / 1024 / 1024).toFixed(1)}GB file...`);
  
  const stream = fs.createWriteStream(outputPath);
  let written = 0;
  
  function writeChunk() {
    let canWrite = true;
    
    while (canWrite && written < size) {
      const remaining = size - written;
      const toWrite = Math.min(CHUNK_SIZE, remaining);
      
      // 生成可压缩的数据（重复模式）
      const pattern = `CHUNK_${Math.floor(written / CHUNK_SIZE)}_`.repeat(1000);
      const chunk = Buffer.from(pattern).slice(0, toWrite);
      
      canWrite = stream.write(chunk);
      written += chunk.length;
      
      if (written % (1024 * 1024 * 1024) === 0) {
        console.log(`  Written: ${(written / 1024 / 1024 / 1024).toFixed(1)}GB`);
      }
    }
    
    if (written < size) {
      stream.once('drain', writeChunk);
    } else {
      stream.end();
      console.log('Done!');
    }
  }
  
  writeChunk();
}

// 生成 base 文件
const basePath = path.join(__dirname, '../datasets/extreme-boundary/large-base.bin');
generateLargeFile(basePath, TARGET_SIZE);
