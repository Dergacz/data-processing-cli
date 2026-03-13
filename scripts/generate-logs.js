import { createWriteStream } from 'fs';
import { parseArgs } from '../src/utils/argParser.js';

const args = parseArgs(process.argv.slice(2));
const output = args.output;
const totalLines = Number(args.lines) || 10000;

if (!output) {
  console.error('Usage: node scripts/generate-logs.js --output <file> --lines <count>');
  process.exit(1);
}

const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG'];
const services = ['user-service', 'auth-service', 'order-service', 'payment-service', 'gateway'];
const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
const paths = [
  '/api/users', '/api/users/profile', '/api/orders', '/api/orders/history',
  '/api/auth/login', '/api/auth/logout', '/api/payments', '/api/payments/refund',
  '/api/products', '/api/products/search', '/api/health', '/api/metrics'
];
const statusCodes = [200, 200, 200, 200, 201, 204, 301, 302, 400, 401, 403, 404, 500, 502, 503];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const writeStream = createWriteStream(output);
let written = 0;
const baseTime = new Date('2026-01-01T00:00:00.000Z').getTime();

function writeBatch() {
  let ok = true;
  while (written < totalLines && ok) {
    const timestamp = new Date(baseTime + written * 1000 + Math.floor(Math.random() * 999)).toISOString();
    const level = randomItem(levels);
    const service = randomItem(services);
    const status = randomItem(statusCodes);
    const responseTime = Math.floor(Math.random() * 2000) + 1;
    const method = randomItem(methods);
    const reqPath = randomItem(paths);

    const line = `${timestamp} ${level} ${service} ${status} ${responseTime} ${method} ${reqPath}\n`;
    ok = writeStream.write(line);
    written++;
  }

  if (written < totalLines) {
    writeStream.once('drain', writeBatch);
  } else {
    writeStream.end(() => {
      console.log(`Generated ${totalLines} log lines to ${output}`);
    });
  }
}

writeBatch();
