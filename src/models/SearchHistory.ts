import mongoose, { Schema, Document } from 'mongoose';
import { IProduct } from './Product';

export interface ISearchHistory extends Document {
  query: string;
  results: IProduct[];
  totalResults: number;
  searchTime: number;
  createdAt: Date;
  userId?: string;
}

const SearchHistorySchema = new Schema<ISearchHistory>(
  {
    query: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    results: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    totalResults: {
      type: Number,
      required: true,
      min: 0,
    },
    searchTime: {
      type: Number,
      required: true,
      min: 0,
    },
    userId: {
      type: String,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
SearchHistorySchema.index({ query: 'text' });
SearchHistorySchema.index({ createdAt: -1 });
SearchHistorySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.SearchHistory ||
  mongoose.model<ISearchHistory>('SearchHistory', SearchHistorySchema);
