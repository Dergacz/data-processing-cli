import path from 'path';

export function resolvePath(inputPath, cwd) {
  if (path.isAbsolute(inputPath)) {
    return path.resolve(inputPath);
  }
  return path.resolve(cwd, inputPath);
}
