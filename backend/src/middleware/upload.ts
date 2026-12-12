import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from './errorHandler';

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const target = path.join(env.uploadDir, 'hoardings');
    ensureDir(target);
    cb(null, target);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, safeName);
  },
});

const privateDocStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const target = path.join(env.uploadDir, 'private-docs');
    ensureDir(target);
    cb(null, target);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, safeName);
  },
});

export const uploadHoardingImages = multer({
  storage: imageStorage,
  limits: { fileSize: env.maxFileSizeBytes, files: 10 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new AppError(400, 'Only JPEG, PNG, and WEBP images are allowed', 'INVALID_FILE'));
    }
    cb(null, true);
  },
});

export const uploadPrivateDocument = multer({
  storage: privateDocStorage,
  limits: { fileSize: env.maxFileSizeBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new AppError(400, 'Only PDF, JPEG, and PNG documents are allowed', 'INVALID_FILE'));
    }
    cb(null, true);
  },
});
