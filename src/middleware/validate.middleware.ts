import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';

/**
 * Middleware factory: wraps any Zod schema and validates req.body.
 * On failure, returns 400 with all validation errors listed clearly.
 */
export const validate = (schema: ZodSchema) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = (result.error.issues || []).map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return res.status(400).json({ success: false, message: 'Validation failed.', errors });
  }
  req.body = result.data; // use sanitized/coerced data
  next();
};

// ─── Auth Schemas ─────────────────────────────────────────────────
export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').trim(),
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

// ─── Product Schemas ───────────────────────────────────────────────
export const createProductSchema = z.object({
  name: z.string().min(2, 'Product name is required').trim(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.number({ message: 'Price must be a number' }).positive('Price must be positive'),
  category: z.string().min(1, 'Category is required'),
  fabric: z.string().optional(),
  stock: z.number().int().min(0).default(0),
  colors: z.array(z.string()).optional().default([]),
  sizes: z.array(z.string()).optional().default([]),
  images: z.array(z.object({ url: z.string().url(), public_id: z.string() })).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial();

// ─── Order Schemas ─────────────────────────────────────────────────
const orderItemSchema = z.object({
  product: z.string().min(1),
  name: z.string().min(1),
  image: z.string(),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  size: z.string().min(1),
  color: z.string().min(1),
});

const shippingAddressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(7),
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().min(4),
  country: z.string().default('India'),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'Order must have at least one item'),
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.enum(['razorpay', 'cod']),
  totalPrice: z.number().positive(),
  shippingPrice: z.number().min(0).default(0),
});

// ─── Cart Schemas ──────────────────────────────────────────────────
export const addToCartSchema = z.object({
  product: z.string().min(1, 'Product ID is required'),
  name: z.string().min(1),
  image: z.string(),
  price: z.number().positive(),
  quantity: z.number().int().positive().default(1),
  size: z.string().min(1, 'Size is required'),
  color: z.string().min(1, 'Color is required'),
});

export const syncCartSchema = z.object({
  items: z.array(addToCartSchema).default([]),
});
