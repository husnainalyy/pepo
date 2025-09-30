import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  price?: number;
  image?: string;
  link: string;
  rating?: number;
  source: string;
  description?: string;
  availability?: string;
  originalPrice?: number;
  discount?: number;
  reviews?: number;
  category?: string;
  brand?: string;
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
    price: {
      type: Number,
      min: 0,
    },
    image: {
      type: String,
      validate: {
        validator: function (v: string) {
          return !v || /^https?:\/\/.+/.test(v);
        },
        message: 'Image must be a valid URL',
      },
    },
    link: {
      type: String,
      required: true,
      validate: {
        validator: function (v: string) {
          return /^https?:\/\/.+/.test(v);
        },
        message: 'Link must be a valid URL',
      },
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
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
      ],
    },
    description: {
      type: String,
      maxlength: 2000,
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
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    discount: {
      type: Number,
      min: 0,
      max: 100,
    },
    reviews: {
      type: Number,
      min: 0,
    },
    category: {
      type: String,
      index: true,
    },
    brand: {
      type: String,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ source: 1, createdAt: -1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });

export default mongoose.models.Product ||
  mongoose.model<IProduct>('Product', ProductSchema);
