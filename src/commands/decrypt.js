import { createReadStream, createWriteStream } from 'fs';
import { stat } from 'fs/promises';
import { createDecipheriv, scryptSync } from 'crypto';
import { pipeline } from 'stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

function readBytes(filePath, start, end) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const stream = createReadStream(filePath, { start, end });
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

export async function decrypt({ input, output, password, cwd }) {
  const inputPath = resolvePath(input, cwd);
  const outputPath = resolvePath(output, cwd);

  const { size: fileSize } = await stat(inputPath);

  const header = await readBytes(inputPath, 0, 27);
  const salt = header.subarray(0, 16);
  const iv = header.subarray(16, 28);

  const authTag = await readBytes(inputPath, fileSize - 16, fileSize - 1);

  const key = scryptSync(password, salt, 32);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  await pipeline(
    createReadStream(inputPath, { start: 28, end: fileSize - 17 }),
    decipher,
    createWriteStream(outputPath)
  );

  return `Decrypted: ${outputPath}`;
}
