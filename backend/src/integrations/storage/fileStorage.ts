import fs from 'fs';
import path from 'path';
import { env } from '../../config/env';

export function resolvePrivateDocPath(storageKey: string): string {
  const safeKey = path.basename(storageKey);
  return path.join(env.uploadDir, 'private-docs', safeKey);
}

export function privateDocExists(storageKey: string): boolean {
  return fs.existsSync(resolvePrivateDocPath(storageKey));
}

export function getPublicUploadUrl(filename: string, folder: 'hoardings' = 'hoardings'): string {
  return `/uploads/${folder}/${path.basename(filename)}`;
}
