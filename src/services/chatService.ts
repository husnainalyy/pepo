import connectDB from '@/lib/mongodb';
import Chat, { IChat, IChatSearch } from '@/models/Chat';
import Product from '@/models/Product';
import { Product as ProductType } from '@/types/product';

export class ChatService {
  static async createChat(
    userId: string,
    searchQuery: string
  ): Promise<{ success: boolean; chatId?: string; error?: string }> {
    try {
      await connectDB();

      const chat = new Chat({
        title:
          searchQuery.length > 50
            ? searchQuery.substring(0, 47) + '...'
            : searchQuery,
        userId,
        searches: [],
        totalProducts: 0,
      });

      const savedChat = await chat.save();
      console.log(
        `🆕 Created new chat "${searchQuery}" for user ${userId} with ID: ${savedChat._id}`
      );

      // Verify the chat was actually saved
      const verifyChat = await Chat.findById(savedChat._id);
      if (!verifyChat) {
        console.error(
          '❌ Chat creation verification failed - chat not found after save'
        );
        return {
          success: false,
          error: 'Chat creation verification failed',
        };
      }

      console.log(
        `✅ Chat creation verified - chat exists with ID: ${verifyChat._id}`
      );
      return {
        success: true,
        chatId: savedChat._id.toString(),
      };
    } catch (error) {
      console.error('Error creating chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async addSearchToChat(
    chatId: string,
    userId: string,
    searchQuery: string,
    products: ProductType[],
    searchTime: number,
    paginationInfo?: {
      totalAvailableProducts?: number;
      currentPage: number;
      hasMoreProducts: boolean;
      isBackgroundFetching?: boolean;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await connectDB();

      console.log(`🔍 Looking for chat ${chatId} for user ${userId}`);
      const chat = await Chat.findOne({ _id: chatId, userId });
      if (!chat) {
        console.error(`❌ Chat not found: ${chatId} for user ${userId}`);

        // Let's also check if the chat exists at all
        const anyChat = await Chat.findById(chatId);
        if (anyChat) {
          console.error(
            `❌ Chat exists but belongs to different user: ${anyChat.userId}`
          );
        } else {
          console.error(`❌ Chat does not exist in database`);
        }

        return {
          success: false,
          error: 'Chat not found or access denied',
        };
      }

      console.log(`✅ Found chat ${chatId} for user ${userId}`);

      // Save products to database
      const savedProducts = await this.saveProducts(products, searchQuery);

      console.log(
        `📝 Adding search "${searchQuery}" to chat ${chatId} with ${savedProducts.length} products`
      );

      // Create new search entry with pagination info
      const newSearch: IChatSearch = {
        query: searchQuery,
        products: savedProducts.map((p) => p._id),
        productCount: savedProducts.length,
        searchTime,
        createdAt: new Date(),
        totalAvailableProducts: paginationInfo?.totalAvailableProducts,
        currentPage: paginationInfo?.currentPage || 1,
        hasMoreProducts: paginationInfo?.hasMoreProducts ?? true,
        isBackgroundFetching: paginationInfo?.isBackgroundFetching || false,
      } as IChatSearch;

      // Add search to chat
      chat.searches.push(newSearch);
      chat.totalProducts += savedProducts.length;
      chat.updatedAt = new Date();

      await chat.save();
      console.log(
        `✅ Search "${searchQuery}" added to existing chat ${chatId} with ${savedProducts.length} products`
      );

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error adding search to chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async loadMoreProductsForSearch(
    chatId: string,
    searchId: string,
    userId: string,
    additionalProducts: ProductType[]
  ): Promise<{ success: boolean; error?: string; addedCount?: number }> {
    try {
      await connectDB();

      console.log(
        `🔄 Loading more products for search ${searchId} in chat ${chatId}`
      );

      const chat = await Chat.findOne({ _id: chatId, userId });
      if (!chat) {
        console.error(`❌ Chat not found: ${chatId} for user ${userId}`);
        return {
          success: false,
          error: 'Chat not found or access denied',
        };
      }

      // Find the specific search
      const search = chat.searches.find(
        (s: { _id: { toString: () => string } }) =>
          s._id.toString() === searchId
      );
      if (!search) {
        console.error(`❌ Search not found: ${searchId} in chat ${chatId}`);
        return {
          success: false,
          error: 'Search not found',
        };
      }

      console.log(
        `✅ Found search "${search.query}" with ${search.productCount} products`
      );

      // Save additional products
      const savedProducts = await this.saveProducts(
        additionalProducts,
        search.query
      );

      // Add new products to the search
      search.products.push(...savedProducts.map((p) => p._id));
      search.productCount += savedProducts.length;
      // Don't increment currentPage here - it represents displayed page, not fetched page
      // currentPage will be incremented by the load-more API when products are actually displayed

      // Update hasMoreProducts based on whether we got a full page
      search.hasMoreProducts = savedProducts.length === 30; // Assuming 30 is the page size

      // Update chat total
      chat.totalProducts += savedProducts.length;
      chat.updatedAt = new Date();

      await chat.save();

      console.log(
        `✅ Added ${savedProducts.length} more products to search "${search.query}"`
      );

      return {
        success: true,
        addedCount: savedProducts.length,
      };
    } catch (error) {
      console.error('Error loading more products:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private static async saveProducts(
    products: ProductType[],
    searchQuery: string
  ): Promise<any[]> {
    const savedProducts = [];
    console.log(
      `💾 Starting to save ${products.length} products to database...`
    );

    for (const product of products) {
      try {
        // Skip products without required fields
        if (!product.name || !product.link || !product.image) {
          console.log(`Skipping product with missing required fields:`, {
            name: product.name,
            link: product.link,
            image: product.image,
          });
          continue;
        }

        // Map ProductType to simplified IProduct format
        const productData = {
          name: product.name,
          imageUrl: product.image,
          price: product.price || 0,
          discount: product.discount,
          rating: product.rating,
          reviewCount: product.reviews,
          websiteIconUrl: (product as any).websiteIconUrl,
          productUrl: product.link,
          source:
            product.source === 'realtime-search' ? 'realtime' : product.source,
        };

        // Use upsert to handle duplicates gracefully
        const savedProduct = await Product.findOneAndUpdate(
          {
            name: product.name,
            productUrl: product.link,
          },
          productData,
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );

        savedProducts.push(savedProduct);
      } catch (error) {
        console.error(`Error saving product ${product.name}:`, error);
      }
    }

    console.log(
      `✅ Successfully saved ${savedProducts.length} products to database`
    );
    return savedProducts;
  }

  static async getUserChats(
    userId: string
  ): Promise<{ success: boolean; chats?: any[]; error?: string }> {
    try {
      await connectDB();

      const chats = await Chat.find({ userId })
        .sort({ updatedAt: -1 })
        .select('title totalProducts searches createdAt updatedAt')
        .lean();

      return {
        success: true,
        chats,
      };
    } catch (error) {
      console.error('Error fetching user chats:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async getChatWithProducts(
    chatId: string,
    userId: string
  ): Promise<{
    success: boolean;
    chat?: any;
    products?: ProductType[];
    error?: string;
  }> {
    try {
      await connectDB();

      const chat = await Chat.findOne({ _id: chatId, userId }).lean();
      if (!chat) {
        return {
          success: false,
          error: 'Chat not found or access denied',
        };
      }

      // Get all product IDs from all searches in this chat
      const allProductIds = (chat as any).searches.flatMap(
        (search: any) => search.products
      );

      // Get all products
      const products = await Product.find({
        _id: { $in: allProductIds },
      }).lean();

      const formattedProducts: ProductType[] = products.map((product: any) => ({
        id: product._id.toString(),
        name: product.name,
        price: product.price,
        image: product.imageUrl,
        link: product.productUrl,
        rating: product.rating,
        source: product.source,
        discount: product.discount,
        reviews: product.reviewCount,
        websiteIconUrl: product.websiteIconUrl,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      }));

      return {
        success: true,
        chat,
        products: formattedProducts,
      };
    } catch (error) {
      console.error('Error getting chat with products:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async deleteChat(
    chatId: string,
    userId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await connectDB();

      const result = await Chat.deleteOne({ _id: chatId, userId });

      if (result.deletedCount === 0) {
        return {
          success: false,
          error: 'Chat not found or access denied',
        };
      }

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error deleting chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async updateSearchPage(
    chatId: string,
    searchId: string,
    userId: string,
    newPage: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const chat = await Chat.findOne({
        _id: chatId,
        userId: userId,
      });

      if (!chat) {
        return {
          success: false,
          error: 'Chat not found',
        };
      }

      const search = chat.searches.find(
        (s: any) => s._id.toString() === searchId
      );

      if (!search) {
        return {
          success: false,
          error: 'Search not found',
        };
      }

      search.currentPage = newPage;
      chat.updatedAt = new Date();

      await chat.save();

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error updating search page:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
