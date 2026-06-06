import { Request, Response } from 'express';
import Product from '../models/Product';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';

// @desc    Get all products with filters
// @route   GET /api/products
export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const {
    category, fabric, color, minPrice, maxPrice,
    sort, search, isFeatured, isNewArrival, page = 1, limit = 12
  } = req.query;

  const query: any = {};

  if (category) query.category = category;
  if (fabric) query.fabric = fabric;
  if (color) query.colors = { $in: [color] };
  if (isFeatured === 'true') query.isFeatured = true;
  if (isNewArrival === 'true') query.isNewArrival = true;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search as string, 'i')] } },
    ];
  }

  const sortMap: Record<string, any> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    'price-low': { price: 1 },
    'price-high': { price: -1 },
    rating: { ratings: -1 },
  };
  const sortOption = sortMap[sort as string] || { createdAt: -1 };

  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(query).sort(sortOption).skip(skip).limit(limitNum),
    Product.countDocuments(query),
  ]);

  res.json({
    success: true,
    products,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
});

// @desc    Get single product by slug
// @route   GET /api/products/:slug
export const getProductBySlug = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) throw new AppError('Product not found.', 404);
  res.json({ success: true, product });
});

// @desc    Create product (admin)
// @route   POST /api/products
export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const { name, ...rest } = req.body;
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const product = await Product.create({ name, slug, ...rest });
  res.status(201).json({ success: true, product });
});

// @desc    Update product (admin)
// @route   PUT /api/products/:id
export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new AppError('Product not found.', 404);
  res.json({ success: true, product });
});

// @desc    Delete product (admin)
// @route   DELETE /api/products/:id
export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  res.json({ success: true, message: 'Product deleted.' });
});

// @desc    Add review
// @route   POST /api/products/:id/reviews
export const addReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const alreadyReviewed = product.reviews.find(
    (r) => r.user.toString() === req.user?._id.toString()
  );
  if (alreadyReviewed) throw new AppError('Product already reviewed.', 400);

  product.reviews.push({
    user: req.user!._id,
    name: req.user!.name,
    rating: Number(rating),
    comment,
    createdAt: new Date(),
  });

  product.numReviews = product.reviews.length;
  product.ratings = product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length;
  await product.save();

  res.status(201).json({ success: true, message: 'Review added.' });
});
