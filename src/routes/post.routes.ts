import express from 'express';
import { getPosts, createPost, deletePost } from '../controllers/post.controller';
import { protect } from '../middleware/auth.middleware';
import { adminOnly } from '../middleware/admin.middleware';

const router = express.Router();

router.get('/', getPosts);
router.post('/', protect, adminOnly, createPost);
router.delete('/:id', protect, adminOnly, deletePost);

export default router;
