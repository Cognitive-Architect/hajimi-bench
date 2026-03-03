/**
 * ICompressionAlgorithm 标准接口
 * Hajimi-Bench 算法角斗场 - 所有算法适配器必须实现此接口
 */

export interface ICompressionAlgorithm {
  /**
   * 压缩：base为基准内容，target为目标内容，返回delta
   */
  compress(base: Buffer, target: Buffer): Promise<Buffer>;
  
  /**
   * 解压：base+delta还原target
   */
  decompress(base: Buffer, delta: Buffer): Promise<Buffer>;
  
  /**
   * 算法标识
   */
  getName(): string;
  
  /**
   * 版本号
   */
  getVersion(): string;
}

/**
 * 压缩结果统计
 */
export interface CompressionStats {
  /** 原始大小 */
  originalSize: number;
  /** Delta大小 */
  deltaSize: number;
  /** 压缩率 (0-1) */
  ratio: number;
  /** 压缩耗时(ms) */
  compressTime: number;
  /** 解压耗时(ms) */
  decompressTime: number;
  /** 峰值内存使用(bytes) */
  peakMemory: number;
}

/**
 * 算法能力声明
 */
export interface AlgorithmCapabilities {
  /** 是否支持流式处理 */
  streaming: boolean;
  /** 是否支持上下文感知 */
  contextAware: boolean;
  /** 最大支持文件大小 */
  maxFileSize: number;
  /** 是否需要外部依赖 */
  externalDeps: boolean;
}
