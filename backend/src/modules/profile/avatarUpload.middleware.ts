import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Multer holds file in memory so magic bytes are verified before anything touches disk.
export const avatarUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(AppError.badRequest('Only JPEG, PNG, WebP, or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
}).single('avatar');

function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | '.gif' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return '.png';
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return '.gif';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

export function getAvatarsDir(): string {
  return path.resolve(env.UPLOAD_DIR, 'avatars');
}

export async function saveAvatarBuffer(
  buffer: Buffer,
): Promise<{ filename: string; publicUrl: string }> {
  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw AppError.badRequest('Invalid image file content. Upload a valid JPEG, PNG, WebP, or GIF.');
  }

  const avatarsDir = getAvatarsDir();
  await fs.mkdir(avatarsDir, { recursive: true });

  const filename = `${crypto.randomUUID()}${ext}`;
  const destination = path.join(avatarsDir, filename);
  await fs.writeFile(destination, buffer);

  return {
    filename,
    publicUrl: `/uploads/avatars/${filename}`,
  };
}

export async function deleteAvatarFile(filename: string | null | undefined): Promise<void> {
  if (!filename) return;
  const safeName = path.basename(filename);
  const filePath = path.join(getAvatarsDir(), safeName);
  try {
    await fs.unlink(filePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      throw err;
    }
  }
}
