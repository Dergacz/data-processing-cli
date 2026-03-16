import { createReadStream } from 'fs';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

export async function count({ input, cwd }) {
  const filePath = resolvePath(input, cwd);
  let lines = 0;
  let words = 0;
  let chars = 0;
  let buffer = '';

  const counter = new Transform({
    transform(chunk, encoding, callback) {
      chars += chunk.length;
      buffer += chunk.toString();
      const parts = buffer.split('\n');
      buffer = parts.pop();
      for (const line of parts) {
        lines++;
        const trimmed = line.trim();
        if (trimmed.length > 0) {
          words += trimmed.split(/\s+/).filter(Boolean).length;
        }
      }
      callback();
    },
    flush(callback) {
      if (buffer.length > 0) {
        const trimmed = buffer.trim();
        if (trimmed.length > 0) {
          words += trimmed.split(/\s+/).filter(Boolean).length;
        }
      }
      callback();
    }
  });

  await pipeline(createReadStream(filePath), counter);

  return `Lines: ${lines}\nWords: ${words}\nCharacters: ${chars}`;
}
