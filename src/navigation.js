import path from 'path';
import { readdir, stat } from 'fs/promises';

export function up(cwd) {
  return path.dirname(cwd);
}

export async function cd(targetPath, cwd) {
  const resolved = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(cwd, targetPath);
  const info = await stat(resolved);
  if (!info.isDirectory()) {
    throw new Error(`Not a directory: ${resolved}`);
  }
  return resolved;
}

export async function ls(cwd) {
  const entries = await readdir(cwd, { withFileTypes: true });
  const folders = [];
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      folders.push(entry.name);
    } else {
      files.push(entry.name);
    }
  }
  folders.sort((a, b) => a.localeCompare(b));
  files.sort((a, b) => a.localeCompare(b));
  const lines = [];
  for (const name of folders) {
    lines.push(`${name}    [folder]`);
  }
  for (const name of files) {
    lines.push(`${name}    [file]`);
  }
  return lines.join('\n');
}
