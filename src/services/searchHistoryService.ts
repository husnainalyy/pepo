import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import SearchHistory from '@/models/SearchHistory';
import { Product as ProductType } from '@/types/product';

export class SearchHistoryService {
  /**
   * Save search results to database
   */
  static async saveSearchResults(
    query: string,
    products: ProductType[],
    userId?: string,
    searchTime?: number
  ): Promise<{ success: boolean; searchHistoryId?: string; error?: string }> {
    try {
      await connectDB();

      // Save products to database
      const savedProducts = await this.saveProducts(products, query);

      // Create search history entry
      const searchHistory = new SearchHistory({
        query,
        results: savedProducts.map((product) => product._id),
        totalResults: savedProducts.length,
        searchTime: searchTime || 0,
        userId,
      });

      const savedSearchHistory = await searchHistory.save();

      return {
        success: true,
        searchHistoryId: savedSearchHistory._id.toString(),
      };
    } catch (error) {
      console.error('Error saving search results:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Save products to database, avoiding duplicates
   */
  private static async saveProducts(
    products: ProductType[],
    searchQuery: string
  ): Promise<any[]> {
    const savedProducts = [];

    for (const product of products) {
      try {
        // Check if product already exists (by unique link)
        const existingProduct = await Product.findOne({
          productUrl: product.link,
        });

        if (existingProduct) {
          // Update existing product basic fields
          await Product.updateOne(
            { _id: existingProduct._id },
            {
              $set: {
                name: product.name,
                imageUrl: product.image,
                price: product.price,
                rating: product.rating,
                reviewCount: product.reviews,
                discount: product.discount,
                websiteIconUrl: product.websiteIconUrl,
                source: product.source,
                updatedAt: new Date(),
              },
            }
          );

          savedProducts.push(existingProduct);
        } else {
          // Create new product
          const newProduct = new Product({
            name: product.name,
            imageUrl: product.image,
            price: product.price,
            discount: product.discount,
            rating: product.rating,
            reviewCount: product.reviews,
            websiteIconUrl: product.websiteIconUrl,
            productUrl: product.link,
            source: product.source,
          });

          const savedProduct = await newProduct.save();
          savedProducts.push(savedProduct);
        }
      } catch (error) {
        console.error(`Error saving product ${product.id}:`, error);
        // Continue with other products even if one fails
      }
    }

    return savedProducts;
  }

  /**
   * Get search history for a user
   */
  static async getSearchHistory(
    userId: string,
    limit = 20
  ): Promise<{ success: boolean; history?: any[]; error?: string }> {
    try {
      await connectDB();

      const history = await SearchHistory.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('query totalResults searchTime createdAt')
        .lean();

      return {
        success: true,
        history,
      };
    } catch (error) {
      console.error('Error getting search history:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get saved search results by search history ID
   */
  static async getSearchResults(
    searchHistoryId: string,
    userId?: string
  ): Promise<{ success: boolean; products?: ProductType[]; error?: string }> {
    try {
      await connectDB();

      // Find the search history entry
      const searchHistory = await SearchHistory.findById(searchHistoryId);

      if (!searchHistory) {
        return {
          success: false,
          error: 'Search history not found',
        };
      }

      // Check if user has access to this search history
      if (userId && searchHistory.userId !== userId) {
        return {
          success: false,
          error: 'Access denied',
        };
      }

      // Get the products
      const products = await Product.find({
        _id: { $in: searchHistory.results },
      }).lean();

      // Convert to ProductType format
      const formattedProducts: ProductType[] = products.map((product) => ({
        id: product._id?.toString(),
        name: product.name,
        description: undefined,
        price: product.price,
        image: product.imageUrl,
        link: product.productUrl,
        rating: product.rating,
        source: product.source,
        discount: product.discount,
        reviews: product.reviewCount,
        websiteIconUrl: product.websiteIconUrl,
      }));

      return {
        success: true,
        products: formattedProducts,
      };
    } catch (error) {
      console.error('Error getting search results:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get search results by query (for recent searches)
   */
  static async getSearchResultsByQuery(
    query: string,
    userId?: string,
    limit = 50
  ): Promise<{ success: boolean; products?: ProductType[]; error?: string }> {
    try {
      await connectDB();

      // Find the most recent search history for this query
      const searchHistory = await SearchHistory.findOne({
        query: { $regex: new RegExp(query, 'i') },
        ...(userId && { userId }),
      })
        .sort({ createdAt: -1 })
        .lean<{ results: any[] }>();

      if (!searchHistory || !Array.isArray(searchHistory.results)) {
        return {
          success: false,
          error: 'No search history found for this query',
        };
      }

      // Get the products
      const products = await Product.find({
        _id: { $in: searchHistory.results },
      })
        .limit(limit)
        .lean();

      // Convert to ProductType format
      const formattedProducts: ProductType[] = products.map((product) => ({
        id: product._id?.toString(),
        name: product.name,
        description: undefined,
        price: product.price,
        image: product.imageUrl,
        link: product.productUrl,
        rating: product.rating,
        source: product.source,
        discount: product.discount,
        reviews: product.reviewCount,
        websiteIconUrl: product.websiteIconUrl,
      }));

      return {
        success: true,
        products: formattedProducts,
      };
    } catch (error) {
      console.error('Error getting search results by query:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Delete search history entry
   */
  static async deleteSearchHistory(
    searchHistoryId: string,
    userId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await connectDB();

      const result = await SearchHistory.deleteOne({
        _id: searchHistoryId,
        userId,
      });

      if (result.deletedCount === 0) {
        return {
          success: false,
          error: 'Search history not found or access denied',
        };
      }

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error deleting search history:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Clear all search history for a user
   */
  static async clearSearchHistory(
    userId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await connectDB();

      await SearchHistory.deleteMany({ userId });

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error clearing search history:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
