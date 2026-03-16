import { createReadStream } from 'fs';
import { readFile } from 'fs/promises';
import { createHash } from 'crypto';
import { resolvePath } from '../utils/pathResolver.js';

const ALLOWED_ALGORITHMS = ['sha256', 'md5', 'sha512'];

export async function hashCompare({ input, hash: hashFile, algorithm = 'sha256', cwd }) {
  if (!ALLOWED_ALGORITHMS.includes(algorithm)) {
    throw new Error(`Unsupported algorithm: ${algorithm}`);
  }

  const filePath = resolvePath(input, cwd);
  const hashFilePath = resolvePath(hashFile, cwd);

  const hashStream = createHash(algorithm);
  const readStream = createReadStream(filePath);

  await new Promise((resolve, reject) => {
    readStream.pipe(hashStream);
    readStream.on('error', reject);
    hashStream.on('error', reject);
    hashStream.on('finish', resolve);
  });

  const computedHash = hashStream.digest('hex');
  const expectedHash = (await readFile(hashFilePath, 'utf-8')).trim();

  if (computedHash.toLowerCase() === expectedHash.toLowerCase()) {
    return 'OK';
  }
  return 'MISMATCH';
}
