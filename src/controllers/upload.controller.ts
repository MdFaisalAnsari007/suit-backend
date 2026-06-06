import { Request, Response } from 'express';
import cloudinary from '../config/cloudinary';
import multer from 'multer';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import path from 'path';

// Use memory storage — serverless environments have ephemeral/read-only filesystems.
// Files are kept in memory as Buffer and streamed directly to Cloudinary.
const storage = multer.memoryStorage();

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed.'));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// ─── Upload image buffer to Cloudinary via upload_stream ──────────
const uploadToCloudinary = (buffer: Buffer): Promise<{ secure_url: string; public_id: string }> =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'anaida-collections',
        transformation: [
          { width: 1200, height: 1500, crop: 'limit', quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Cloudinary upload failed.'));
        resolve({ secure_url: result.secure_url, public_id: result.public_id });
      }
    );
    stream.end(buffer);
  });

// @desc    Upload image to Cloudinary
// @route   POST /api/upload/image
export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new AppError('No image file provided.', 400);

  const result = await uploadToCloudinary(req.file.buffer);

  res.json({
    success: true,
    url: result.secure_url,
    public_id: result.public_id,
  });
});

// @desc    Delete image from Cloudinary
// @route   POST /api/upload/delete
export const deleteImage = asyncHandler(async (req: Request, res: Response) => {
  const { public_id } = req.body;

  if (!public_id || typeof public_id !== 'string') {
    throw new AppError('Invalid or missing public_id.', 400);
  }

  await cloudinary.uploader.destroy(public_id);
  res.json({ success: true, message: 'Image deleted.' });
});
