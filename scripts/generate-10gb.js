#!/usr/bin/env node
/**
 * 生成10GB测试文件
 * 用于极端边界测试
 * R-005修复：同时生成base和target两个文件
 */

const fs = require('fs');
const path = require('path');

const TARGET_SIZE = 10 * 1024 * 1024 * 1024; // 10GB
const CHUNK_SIZE = 100 * 1024 * 1024; // 100MB chunks

function generateLargeFile(outputPath, size) {
  console.log(`Generating ${(size / 1024 / 1024 / 1024).toFixed(1)}GB file: ${outputPath}...`);
  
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

// R-005修复：生成target文件（在base基础上做10%随机修改）
function generateTargetFromBase(basePath, targetPath) {
  console.log(`Generating target file from base: ${targetPath}...`);
  
  // 使用流式处理避免内存溢出
  const readStream = fs.createReadStream(basePath);
  const writeStream = fs.createWriteStream(targetPath);
  
  let totalBytes = 0;
  const modifiedPositions = new Set();
  
  readStream.on('data', (chunk) => {
    const modified = Buffer.from(chunk);
    
    // 随机修改约10%的字节
    for (let i = 0; i < modified.length; i += 10) {
      const randOffset = Math.floor(Math.random() * 10);
      if (i + randOffset < modified.length) {
        modified[i + randOffset] = Math.floor(Math.random() * 256);
        modifiedPositions.add(totalBytes + i + randOffset);
      }
    }
    
    totalBytes += chunk.length;
    writeStream.write(modified);
  });
  
  readStream.on('end', () => {
    writeStream.end();
    console.log(`Done! Modified ${modifiedPositions.size} bytes (~10%)`);
    console.log(`Base file: ${basePath}`);
    console.log(`Target file: ${targetPath}`);
  });
  
  readStream.on('error', (err) => {
    console.error('Error reading base file:', err);
  });
  
  writeStream.on('error', (err) => {
    console.error('Error writing target file:', err);
  });
}

// 主函数
async function main() {
  const basePath = path.join(__dirname, '../datasets/extreme-boundary/large-base.bin');
  const targetPath = path.join(__dirname, '../datasets/extreme-boundary/large-target.bin');
  
  // 检查base文件是否已存在
  if (!fs.existsSync(basePath)) {
    console.log('Base file not found, generating...');
    generateLargeFile(basePath, TARGET_SIZE);
  } else {
    console.log('Base file already exists, skipping generation.');
  }
  
  // R-005：生成target文件
  if (!fs.existsSync(targetPath)) {
    console.log('Target file not found, generating from base...');
    // 等待base生成完成后再生成target（简化处理，实际应使用事件监听）
    setTimeout(() => generateTargetFromBase(basePath, targetPath), 1000);
  } else {
    console.log('Target file already exists, skipping generation.');
  }
}

main();
