import { parentPort, workerData } from 'worker_threads';
import { createReadStream } from 'fs';

const { filePath, start, end } = workerData;

const stats = {
  total: 0,
  levels: {},
  status: {},
  pathCounts: {},
  responseTimeSum: 0
};

let buffer = '';

const stream = createReadStream(filePath, { start, end: end - 1 });

stream.on('data', (chunk) => {
  buffer += chunk.toString();
  const parts = buffer.split('\n');
  buffer = parts.pop();

  for (const line of parts) {
    processLine(line);
  }
});

stream.on('end', () => {
  if (buffer.trim().length > 0) {
    processLine(buffer);
  }
  parentPort.postMessage(stats);
});

stream.on('error', (err) => {
  parentPort.postMessage({ error: err.message });
});

function processLine(line) {
  const trimmed = line.trim();
  if (trimmed.length === 0) return;

  const parts = trimmed.split(' ');
  if (parts.length < 7) return;

  const [, level, , statusCode, responseTimeMs, , reqPath] = parts;

  stats.total++;

  stats.levels[level] = (stats.levels[level] || 0) + 1;

  const statusClass = Math.floor(Number(statusCode) / 100) + 'xx';
  stats.status[statusClass] = (stats.status[statusClass] || 0) + 1;

  stats.pathCounts[reqPath] = (stats.pathCounts[reqPath] || 0) + 1;

  stats.responseTimeSum += Number(responseTimeMs);
}
