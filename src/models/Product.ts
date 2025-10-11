import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  imageUrl: string;
  price: number;
  discount?: number;
  rating?: number;
  reviewCount?: number;
  websiteIconUrl?: string;
  productUrl: string;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    imageUrl: {
      type: String,
      required: true,
      validate: {
        validator: function (v: string) {
          return /^https?:\/\/.+/.test(v);
        },
        message: 'Image URL must be a valid URL',
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      min: 0,
      max: 100,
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
    websiteIconUrl: {
      type: String,
      validate: {
        validator: function (v: string) {
          return !v || /^https?:\/\/.+/.test(v);
        },
        message: 'Website icon URL must be a valid URL',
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
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
ProductSchema.index({ name: 'text' });
ProductSchema.index({ source: 1, createdAt: -1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });

export default mongoose.models.Product ||
  mongoose.model<IProduct>('Product', ProductSchema);
