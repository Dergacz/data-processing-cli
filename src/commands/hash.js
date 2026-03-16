import { createReadStream } from 'fs';
import { writeFile } from 'fs/promises';
import { createHash } from 'crypto';
import path from 'path';
import { resolvePath } from '../utils/pathResolver.js';

const ALLOWED_ALGORITHMS = ['sha256', 'md5', 'sha512'];

export async function hash({ input, algorithm = 'sha256', save, cwd }) {
  if (!ALLOWED_ALGORITHMS.includes(algorithm)) {
    throw new Error(`Unsupported algorithm: ${algorithm}. Allowed: ${ALLOWED_ALGORITHMS.join(', ')}`);
  }

  const filePath = resolvePath(input, cwd);
  const hashStream = createHash(algorithm);
  const readStream = createReadStream(filePath);

  await new Promise((resolve, reject) => {
    readStream.pipe(hashStream);
    readStream.on('error', reject);
    hashStream.on('error', reject);
    hashStream.on('finish', resolve);
  });

  const hex = hashStream.digest('hex');
  const result = `${algorithm}: ${hex}`;

  if (save) {
    const hashFilePath = `${filePath}.${algorithm}`;
    await writeFile(hashFilePath, hex);
  }

  return result;
}
