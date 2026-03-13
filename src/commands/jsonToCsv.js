import { createReadStream, createWriteStream } from 'fs';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

function escapeCsvValue(value) {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

class JsonToCsvTransform extends Transform {
  constructor() {
    super();
    this.chunks = [];
  }

  _transform(chunk, encoding, callback) {
    this.chunks.push(chunk.toString());
    callback();
  }

  _flush(callback) {
    try {
      const data = JSON.parse(this.chunks.join(''));
      if (!Array.isArray(data) || data.length === 0) {
        callback(new Error('Input JSON must be a non-empty array'));
        return;
      }

      const headers = Object.keys(data[0]);
      this.push(headers.join(',') + '\n');

      for (const obj of data) {
        const values = headers.map(h => escapeCsvValue(obj[h] !== undefined ? obj[h] : ''));
        this.push(values.join(',') + '\n');
      }
      callback();
    } catch (err) {
      callback(err);
    }
  }
}

export async function jsonToCsv({ input, output, cwd }) {
  const inputPath = resolvePath(input, cwd);
  const outputPath = resolvePath(output, cwd);

  await pipeline(
    createReadStream(inputPath, { encoding: 'utf-8' }),
    new JsonToCsvTransform(),
    createWriteStream(outputPath)
  );

  return `Converted JSON to CSV: ${outputPath}`;
}
