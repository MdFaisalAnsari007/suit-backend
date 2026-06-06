import { Request, Response } from 'express';
import Post from '../models/Post';
import asyncHandler from '../utils/asyncHandler';
import AppError from '../utils/AppError';
import cloudinary from '../config/cloudinary';

// @desc    Get all posts
// @route   GET /api/posts
export const getPosts = asyncHandler(async (_req: Request, res: Response) => {
  const posts = await Post.find().sort({ createdAt: -1 });
  res.json({ success: true, posts });
});

// @desc    Create a post (Admin only) - now stores Cloudinary URL not base64
// @route   POST /api/posts
export const createPost = asyncHandler(async (req: Request, res: Response) => {
  const { image, public_id, caption, author } = req.body;
  const post = await Post.create({ image, public_id, caption, author });
  res.status(201).json({ success: true, post });
});

// @desc    Delete a post + remove image from Cloudinary
// @route   DELETE /api/posts/:id
export const deletePost = asyncHandler(async (req: Request, res: Response) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);

  // If we have a public_id, clean up from Cloudinary too
  if (post.public_id) {
    try {
      await cloudinary.uploader.destroy(post.public_id);
    } catch (e) {
      console.warn('Could not delete image from Cloudinary:', e);
    }
  }

  await Post.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Post removed' });
});

