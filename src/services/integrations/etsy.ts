import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';
import fs from 'fs';
import path from 'path';

export class EtsyApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.RAPIDAPI_KEY || 'no-key-configured';
    super('https://etsy-api2.p.rapidapi.com', apiKey, 'etsy', 30000);
    this.rapidApiHost = 'etsy-api2.p.rapidapi.com';
  }

  protected addAuthentication(config: any): void {
    // RapidAPI uses specific headers for authentication
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
    };
  }

  /**
   * Save log data to file
   */
  private saveLogToFile(logData: any, query: string, type: string): void {
    try {
      const logsDir = path.join(process.cwd(), 'logs', 'etsy');
      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `etsy-${type}-${query.replace(/[^a-zA-Z0-9]/g, '-')}-${timestamp}.json`;
      const filepath = path.join(logsDir, filename);

      const logEntry = {
        timestamp: new Date().toISOString(),
        query,
        type,
        data: logData,
      };

      fs.writeFileSync(filepath, JSON.stringify(logEntry, null, 2));
      console.log(`📁 Etsy log saved: ${filename}`);
    } catch (error) {
      console.error('❌ Failed to save Etsy log:', error);
    }
  }

  /**
   * Search for products on Etsy using RapidAPI
   */
  async searchProducts(query: string, limit = 20): Promise<ApiResponse<any[]>> {
    try {
      console.log(
        `🔍 Etsy: Starting product search for "${query}" (limit: ${limit})`
      );

      if (!this.apiKey || this.apiKey === 'no-key-configured') {
        const errorMsg = 'RapidAPI key not configured. Skipping Etsy search.';
        console.warn('⚠️ Etsy API:', errorMsg);

        // Save error log
        this.saveLogToFile(
          { error: errorMsg, apiKey: 'not-configured' },
          query,
          'search-error'
        );

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // RapidAPI Etsy search endpoint
      const searchParams = new URLSearchParams({
        query: query,
        limit: Math.min(limit, 100).toString(), // Etsy API limit
        offset: '0',
        sort_on: 'relevance',
        sort_order: 'desc',
      });

      console.log(
        `📡 Etsy: Making RapidAPI request with params:`,
        Object.fromEntries(searchParams)
      );

      const response = await this.makeRequest(
        `/product/search?${searchParams.toString()}`
      );

      // Save raw response
      this.saveLogToFile(response, query, 'rapidapi-response');

      if (!response.success) {
        console.warn('⚠️ Etsy API request failed:', response.error);
        this.saveLogToFile(
          { error: response.error, success: false },
          query,
          'rapidapi-error'
        );
        return {
          success: false,
          error: response.error || 'Etsy RapidAPI request failed',
          source: this.source,
        };
      }

      const data = response.data as any;
      const products = data.response || [];

      console.log(
        `📥 Etsy: Received ${products.length} products from RapidAPI for "${query}"`
      );

      // Save products data
      this.saveLogToFile(products, query, 'rapidapi-products');

      if (!Array.isArray(products) || products.length === 0) {
        const errorMsg = 'No products found from Etsy RapidAPI';
        this.saveLogToFile(
          { error: errorMsg, products: [] },
          query,
          'no-products-error'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Transform Etsy products to our standard format
      const transformedProducts = products.map((product: any) => {
        const price = parseFloat(
          product.price?.salePrice || product.price?.originalPrice || '0'
        );
        const originalPrice = parseFloat(product.price?.originalPrice || '0');
        const discount = product.price?.discount || '';

        return {
          name: product.title || 'Etsy Product',
          description: product.title || '', // Etsy doesn't provide detailed descriptions in search
          category: this.categorizeProduct(query),
          price: price,
          brand: product.shopName || 'Etsy Seller',
          link: product.productUrl || '',
          image: product.imageUrl || '',
          rating: this.parseRating(product.rating),
          reviews: 0, // Etsy search doesn't provide review count
          source: 'etsy',
          rawData: {
            listingId: product.listingId,
            shopId: product.shopId,
            shopName: product.shopName,
            bestseller: product.bestseller || false,
            originalPrice: originalPrice,
            discount: discount,
            currency: product.price?.currency || '$',
            linkSource: 'etsy_direct',
            isDirectRetailerLink: true,
            retailerName: 'Etsy',
          },
        };
      });

      console.log(
        `🔧 Etsy: Transformed ${transformedProducts.length} products to standard format`
      );

      // Save transformed products
      this.saveLogToFile(transformedProducts, query, 'transformed-products');

      // Filter out products without valid links
      const validProducts = transformedProducts.filter(
        (product) => product.link && product.link.startsWith('http')
      );

      console.log(
        `✅ Etsy: Found ${validProducts.length} valid products (${transformedProducts.length - validProducts.length} filtered out)`
      );

      // Save final results
      this.saveLogToFile(
        {
          totalProducts: validProducts.length,
          totalReceived: products.length,
          filteredOut: transformedProducts.length - validProducts.length,
          successRate: `${((validProducts.length / products.length) * 100).toFixed(1)}%`,
          products: validProducts,
        },
        query,
        'final-results'
      );

      if (validProducts.length === 0) {
        const errorMsg = 'No valid products found from Etsy after filtering';
        console.error('❌ Etsy:', errorMsg);
        this.saveLogToFile(
          { error: errorMsg, received: products.length },
          query,
          'no-valid-products'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      console.log(
        `✅ Etsy: Successfully found ${validProducts.length} products from RapidAPI`
      );
      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Etsy search error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Etsy:', errorMsg);
      this.saveLogToFile(
        {
          error: errorMsg,
          stack: error instanceof Error ? error.stack : undefined,
        },
        query,
        'search-exception'
      );
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  /**
   * Categorize product based on query
   */
  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();

    if (
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('dress') ||
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('hoodie') ||
      lowerQuery.includes('fashion')
    ) {
      return 'Fashion';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('decor') ||
      lowerQuery.includes('ornament')
    ) {
      return 'Home & Garden';
    } else if (
      lowerQuery.includes('art') ||
      lowerQuery.includes('print') ||
      lowerQuery.includes('sticker')
    ) {
      return 'Art & Collectibles';
    } else if (
      lowerQuery.includes('jewelry') ||
      lowerQuery.includes('ring') ||
      lowerQuery.includes('necklace')
    ) {
      return 'Jewelry';
    } else if (
      lowerQuery.includes('craft') ||
      lowerQuery.includes('handmade')
    ) {
      return 'Crafts & Supplies';
    } else {
      return 'Handmade';
    }
  }

  /**
   * Parse rating from string to number
   */
  private parseRating(rating: string | number): number {
    if (typeof rating === 'number') return rating;
    if (typeof rating === 'string') {
      const parsed = parseFloat(rating);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }
}
