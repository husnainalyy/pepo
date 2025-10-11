import mongoose, { Schema, Document } from 'mongoose';
import { IProduct } from './Product';

export interface IChat extends Document {
  title: string;
  userId: string;
  searches: IChatSearch[];
  totalProducts: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IChatSearch extends Document {
  query: string;
  products: mongoose.Types.ObjectId[];
  productCount: number;
  searchTime: number;
  createdAt: Date;
  // Pagination fields
  totalAvailableProducts?: number; // Total products available from API
  currentPage: number; // Current page fetched
  hasMoreProducts: boolean; // Whether more products are available
  isBackgroundFetching?: boolean; // Whether background fetch is in progress
}

const ChatSearchSchema = new Schema<IChatSearch>(
  {
    query: {
      type: String,
      required: true,
      trim: true,
    },
    products: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    productCount: {
      type: Number,
      required: true,
      min: 0,
    },
    searchTime: {
      type: Number,
      required: true,
      min: 0,
    },
    // Pagination fields
    totalAvailableProducts: {
      type: Number,
      min: 0,
    },
    currentPage: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    hasMoreProducts: {
      type: Boolean,
      required: true,
      default: true,
    },
    isBackgroundFetching: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const ChatSchema = new Schema<IChat>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    searches: [ChatSearchSchema],
    totalProducts: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

ChatSchema.index({ userId: 1, createdAt: -1 });
ChatSchema.index({ title: 'text' });

export default mongoose.models.Chat ||
  mongoose.model<IChat>('Chat', ChatSchema);
