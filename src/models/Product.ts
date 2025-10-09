import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  id: string;
  title: string;
  description?: string;
  price: number;
  originalPrice?: number;
  currency: string;
  brand?: string;
  category?: string;
  subcategory?: string;
  imageUrl?: string;
  productUrl: string;
  source: string;
  availability?: string;
  rating?: number;
  reviewCount?: number;
  discount?: number;
  tags?: string[];
  specifications?: Record<string, any>;
  variants?: any[];
  shipping?: {
    free: boolean;
    estimatedDays: string;
    cost: number;
  };
  seller?: {
    name: string;
    rating: number;
    reviewCount: number;
  };
  metadata?: {
    searchQuery?: string;
    sourceType?: string;
    lastUpdated: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      maxlength: 2000,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      default: 'USD',
    },
    brand: {
      type: String,
      index: true,
    },
    category: {
      type: String,
      index: true,
    },
    subcategory: {
      type: String,
      index: true,
    },
    imageUrl: {
      type: String,
      validate: {
        validator: function (v: string) {
          return !v || /^https?:\/\/.+/.test(v);
        },
        message: 'Image URL must be a valid URL',
      },
    },
    productUrl: {
      type: String,
      required: true,
      validate: {
        validator: function (v: string) {
          return /^https?:\/\/.+/.test(v);
        },
        message: 'Product URL must be a valid URL',
      },
    },
    source: {
      type: String,
      required: true,
      enum: [
        'amazon',
        'ebay',
        'etsy',
        'poshmark',
        'serpapi',
        'openai',
        'perplexity',
        'rainforest',
        'brave',
        'farfetch',
        'target',
        'sephora',
        'scrapingbee',
        'realtime',
      ],
    },
    availability: {
      type: String,
      enum: [
        'in_stock',
        'out_of_stock',
        'limited',
        'pre_order',
        'discontinued',
      ],
      default: 'in_stock',
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      min: 0,
    },
    discount: {
      type: Number,
      min: 0,
      max: 100,
    },
    tags: [String],
    specifications: {
      type: Schema.Types.Mixed,
      default: {},
    },
    variants: [Schema.Types.Mixed],
    shipping: {
      free: { type: Boolean, default: false },
      estimatedDays: { type: String, default: '3-7' },
      cost: { type: Number, default: 0 },
    },
    seller: {
      name: { type: String, default: 'Unknown' },
      rating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
    },
    metadata: {
      searchQuery: String,
      sourceType: String,
      lastUpdated: { type: String, required: true },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
ProductSchema.index({ title: 'text', description: 'text' });
ProductSchema.index({ source: 1, createdAt: -1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });
ProductSchema.index({ brand: 1 });
ProductSchema.index({ category: 1, subcategory: 1 });
ProductSchema.index({ 'metadata.searchQuery': 1 });

export default mongoose.models.Product ||
  mongoose.model<IProduct>('Product', ProductSchema);
