import mongoose, { Document, Schema } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number;
  category: string;
  fabric: string;
  colors: string[];
  sizes: string[];
  images: { url: string; public_id: string }[];
  stock: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  ratings: number;
  numReviews: number;
  reviews: {
    user: mongoose.Types.ObjectId;
    name: string;
    rating: number;
    comment: string;
    createdAt: Date;
  }[];
  tags: string[];
  createdAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    category: {
      type: String,
      required: true,
      enum: [
        'Lawn Suits',
        'Bridal Wear',
        'Pret Collections',
        'Unstitched',
        'Formal Wear',
        'Casual Wear',
        'Embroidered',
        'Silk & Chiffon',
        'Winter Collections',
        'Luxury Pret',
      ],
    },
    fabric: {
      type: String,
      required: true,
      enum: ['Lawn', 'Chiffon', 'Silk', 'Organza', 'Linen', 'Cotton', 'Velvet', 'Net', 'Georgette'],
    },
    colors: [{ type: String }],
    sizes: [{ type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'] }],
    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
      },
    ],
    stock: { type: Number, required: true, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    ratings: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    reviews: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    tags: [String],
  },
  { timestamps: true }
);

// Auto-generate slug from name
productSchema.pre('validate', function () {
  if (this.isModified('name') && !this.slug) {
    this.slug = (this as any).name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
});

const Product = mongoose.model<IProduct>('Product', productSchema);
export default Product;
