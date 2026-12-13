import { UnsupportedMediaTypeException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

// Typy, które FilesService potrafi przetworzyć (dokumenty i tekst)
export const ALLOWED_UPLOAD_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/markdown',
  'text/csv',
];

// Pliki są trzymane w pamięci (memoryStorage), więc limit chroni też przed zapchaniem RAM poda
export const documentUploadOptions: MulterOptions = {
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_UPLOAD_MIME_TYPES.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(
        new UnsupportedMediaTypeException(
          `Unsupported file type: ${file.mimetype}`,
        ),
        false,
      );
    }
  },
};
