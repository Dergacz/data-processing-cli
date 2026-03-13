import { createReadStream, createWriteStream } from 'fs';
import { createCipheriv, randomBytes, scryptSync } from 'crypto';
import { resolvePath } from '../utils/pathResolver.js';

export async function encrypt({ input, output, password, cwd }) {
  const inputPath = resolvePath(input, cwd);
  const outputPath = resolvePath(output, cwd);

  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = scryptSync(password, salt, 32);
  const cipher = createCipheriv('aes-256-gcm', key, iv);

  return new Promise((resolve, reject) => {
    const readStream = createReadStream(inputPath);
    const writeStream = createWriteStream(outputPath);

    writeStream.write(salt);
    writeStream.write(iv);

    readStream.on('error', reject);
    writeStream.on('error', reject);

    readStream.pipe(cipher);

    cipher.on('data', (chunk) => {
      writeStream.write(chunk);
    });

    cipher.on('end', () => {
      writeStream.write(cipher.getAuthTag());
      writeStream.end();
    });

    writeStream.on('finish', () => {
      resolve(`Encrypted: ${outputPath}`);
    });
  });
}
