import { Injectable } from '@nestjs/common';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import {
  InvalidTarget,
  MAX_TARGET_BYTES,
  TargetCompiler,
} from '../application/target-compiler';
import { validPrimaryPhotoRaster } from '../domain/primary-photo';

export const MINDAR_COMPILER = 'mind-ar@1.2.5/tfjs@4.22.0/cpu/sharp@0.35.5';
export const SOURCE_TRANSFORM =
  'primary-month-slot/auto-orient/center-cover-1024/white-srgb/v2';

type CompiledTarget = Awaited<ReturnType<TargetCompiler['compile']>>;

@Injectable()
export class MindARTargetCompiler extends TargetCompiler {
  async compile(source: Uint8Array, aspect: 1 | 2, signal: AbortSignal) {
    signal.throwIfAborted();
    const worker = new Worker(join(__dirname, 'mindar-thread.mjs'), {
      workerData: { source, aspect },
      resourceLimits: { maxOldGenerationSizeMb: 256 },
    });
    const result = await new Promise<CompiledTarget>((resolve, reject) => {
      const abort = () => reject(new Error('Target preparation interrupted.'));
      signal.addEventListener('abort', abort, { once: true });
      worker.once('error', reject);
      worker.once('exit', () => reject(new Error('Target compiler exited.')));
      worker.once(
        'message',
        (message: CompiledTarget | null) => {
          if (
            !message ||
            !(message.bytes instanceof Uint8Array) ||
            !message.bytes.length ||
            message.bytes.length > MAX_TARGET_BYTES ||
            !/^[a-f0-9]{64}$/.test(message.pixelDigest) ||
            !validPrimaryPhotoRaster(message.regionWidth, message.regionHeight, aspect)
          )
            reject(new InvalidTarget());
          else resolve(message);
        },
      );
      worker.once('exit', () => signal.removeEventListener('abort', abort));
      if (signal.aborted) abort();
    }).finally(() => worker.terminate());
    signal.throwIfAborted();
    return result;
  }
}
