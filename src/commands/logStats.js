import { stat } from 'fs/promises';
import { createReadStream } from 'fs';
import { writeFile } from 'fs/promises';
import { Worker } from 'worker_threads';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolvePath } from '../utils/pathResolver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKER_PATH = path.resolve(__dirname, '../workers/logWorker.js');

function findLineBreak(filePath, offset, fileSize) {
  if (offset === 0) return Promise.resolve(0);
  if (offset >= fileSize) return Promise.resolve(fileSize);

  return new Promise((resolve, reject) => {
    const searchStart = Math.max(0, offset);
    const searchEnd = Math.min(offset + 512, fileSize - 1);
    const chunks = [];
    const stream = createReadStream(filePath, { start: searchStart, end: searchEnd });
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => {
      const buf = Buffer.concat(chunks).toString();
      const nlIndex = buf.indexOf('\n');
      if (nlIndex === -1) {
        resolve(fileSize);
      } else {
        resolve(searchStart + nlIndex + 1);
      }
    });
    stream.on('error', reject);
  });
}

function runWorker(filePath, start, end) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_PATH, {
      workerData: { filePath, start, end }
    });
    worker.on('message', (msg) => {
      if (msg.error) {
        reject(new Error(msg.error));
      } else {
        resolve(msg);
      }
    });
    worker.on('error', reject);
  });
}

export async function logStats({ input, output, cwd }) {
  const inputPath = resolvePath(input, cwd);
  const outputPath = resolvePath(output, cwd);

  const { size: fileSize } = await stat(inputPath);
  const numWorkers = os.cpus().length;

  const boundaries = [0];
  for (let i = 1; i < numWorkers; i++) {
    const approxOffset = Math.floor(fileSize / numWorkers * i);
    const boundary = await findLineBreak(inputPath, approxOffset, fileSize);
    boundaries.push(boundary);
  }
  boundaries.push(fileSize);

  const workers = [];
  for (let i = 0; i < numWorkers; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (start < end) {
      workers.push(runWorker(inputPath, start, end));
    }
  }

  const results = await Promise.all(workers);

  const merged = {
    total: 0,
    levels: {},
    status: {},
    pathCounts: {},
    responseTimeSum: 0
  };

  for (const r of results) {
    merged.total += r.total;
    merged.responseTimeSum += r.responseTimeSum;
    for (const [k, v] of Object.entries(r.levels)) {
      merged.levels[k] = (merged.levels[k] || 0) + v;
    }
    for (const [k, v] of Object.entries(r.status)) {
      merged.status[k] = (merged.status[k] || 0) + v;
    }
    for (const [k, v] of Object.entries(r.pathCounts)) {
      merged.pathCounts[k] = (merged.pathCounts[k] || 0) + v;
    }
  }

  const topPaths = Object.entries(merged.pathCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([p, count]) => ({ path: p, count }));

  const avgResponseTimeMs = merged.total > 0
    ? Math.round((merged.responseTimeSum / merged.total) * 100) / 100
    : 0;

  const result = {
    total: merged.total,
    levels: merged.levels,
    status: merged.status,
    topPaths,
    avgResponseTimeMs
  };

  await writeFile(outputPath, JSON.stringify(result, null, 2));

  return `Log stats written to: ${outputPath}`;
}
