import { createReadStream, createWriteStream } from 'fs';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

class CsvToJsonTransform extends Transform {
  constructor() {
    super();
    this.headers = null;
    this.buffer = '';
    this.isFirst = true;
  }

  _transform(chunk, encoding, callback) {
    this.buffer += chunk.toString();
    const parts = this.buffer.split('\n');
    this.buffer = parts.pop();

    for (const rawLine of parts) {
      const line = rawLine.replace(/\r$/, '');
      if (line.length === 0) continue;

      if (this.headers === null) {
        this.headers = line.split(',').map(h => h.trim());
        this.push('[\n');
      } else {
        const values = line.split(',');
        const obj = {};
        for (let i = 0; i < this.headers.length; i++) {
          obj[this.headers[i]] = values[i] !== undefined ? values[i].trim() : '';
        }
        if (!this.isFirst) {
          this.push(',\n');
        }
        this.push('  ' + JSON.stringify(obj));
        this.isFirst = false;
      }
    }
    callback();
  }

  _flush(callback) {
    if (this.buffer.length > 0) {
      const line = this.buffer.replace(/\r$/, '');
      if (line.length > 0 && this.headers !== null) {
        const values = line.split(',');
        const obj = {};
        for (let i = 0; i < this.headers.length; i++) {
          obj[this.headers[i]] = values[i] !== undefined ? values[i].trim() : '';
        }
        if (!this.isFirst) {
          this.push(',\n');
        }
        this.push('  ' + JSON.stringify(obj));
      } else if (this.headers === null && line.length > 0) {
        this.headers = line.split(',').map(h => h.trim());
        this.push('[\n');
      }
    }
    this.push('\n]');
    callback();
  }
}

export async function csvToJson({ input, output, cwd }) {
  const inputPath = resolvePath(input, cwd);
  const outputPath = resolvePath(output, cwd);

  await pipeline(
    createReadStream(inputPath, { encoding: 'utf-8' }),
    new CsvToJsonTransform(),
    createWriteStream(outputPath)
  );

  return `Converted CSV to JSON: ${outputPath}`;
}
