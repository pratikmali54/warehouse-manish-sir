import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
]);

const MAX_BYTES = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024;

export function getUploadDir() {
  const configured = process.env.LOCAL_UPLOAD_DIR || './storage/uploads';
  return path.resolve(process.cwd(), configured);
}

export function validateUpload(file) {
  if (!file || typeof file === 'string') {
    throw new Error('No file provided.');
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type}. Allowed: PDF, PNG, JPEG, WebP, CSV, Excel, TXT.`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`File exceeds maximum allowed size of ${process.env.MAX_UPLOAD_SIZE_MB || 10} MB.`);
  }
}

export async function saveUploadedFile(file) {
  validateUpload(file);
  const ext = path.extname(file.name || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10);
  const storedName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const provider = process.env.FILE_STORAGE_PROVIDER === 's3' ? 's3' : 'local';

  if (provider === 's3') {
    throw new Error(
      'S3 storage adapter requires S3 credentials configuration. Set FILE_STORAGE_PROVIDER=local for local storage.'
    );
  }

  const uploadDir = getUploadDir();
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, storedName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);

  return {
    provider: 'local',
    storedName,
    storageKey: storedName,
    originalName: path.basename(file.name || 'attachment'),
    mimeType: file.type,
    size: buffer.length,
  };
}

export async function readUploadedFile(storageKey) {
  const safeName = path.basename(storageKey);
  const filePath = path.join(getUploadDir(), safeName);
  return fs.readFile(filePath);
}

export async function deleteUploadedFile(storageKey) {
  try {
    const safeName = path.basename(storageKey);
    const filePath = path.join(getUploadDir(), safeName);
    await fs.unlink(filePath);
  } catch {
    // ignore missing file
  }
}
