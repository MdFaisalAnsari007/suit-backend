import { Router } from 'express';
import { uploadImage, deleteImage, upload } from '../controllers/upload.controller';
import { protect } from '../middleware/auth.middleware';
import { adminOnly } from '../middleware/admin.middleware';

const router = Router();

// POST /api/upload/image — upload to Cloudinary
router.post('/image', protect, adminOnly, upload.single('image'), uploadImage);

// POST /api/upload/delete — delete from Cloudinary (using POST body to avoid URL encoding issues with Cloudinary public_ids containing '/')
router.post('/delete', protect, adminOnly, deleteImage);

export default router;
