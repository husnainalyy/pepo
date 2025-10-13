import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';
import { ScrapingBeeIntegration } from './scrapingbee';
import fs from 'fs';
import path from 'path';

export class FarfetchApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;
  private scrapingbee: ScrapingBeeIntegration;

  constructor() {
    const apiKey = process.env.RAPIDAPI_KEY || 'no-key-configured';
    super('https://farfetch-data.p.rapidapi.com', apiKey, 'farfetch', 30000);
    this.rapidApiHost = 'farfetch-data.p.rapidapi.com';
    this.scrapingbee = new ScrapingBeeIntegration();
  }

  /**
   * Save log data to file
   */
  private saveLogToFile(logData: any, query: string, type: string): void {
    try {
      const logsDir = path.join(process.cwd(), 'logs', 'farfetch');
      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `farfetch-${type}-${query.replace(/[^a-zA-Z0-9]/g, '-')}-${timestamp}.json`;
      const filepath = path.join(logsDir, filename);

      const logEntry = {
        timestamp: new Date().toISOString(),
        query,
        type,
        data: logData,
      };

      fs.writeFileSync(filepath, JSON.stringify(logEntry, null, 2));
      console.log(`📁 Farfetch log saved: ${filename}`);
    } catch (error) {
      console.error('❌ Failed to save Farfetch log:', error);
    }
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
   * Get product IDs from Farfetch using RapidAPI search
   */
  async getFarfetchProductIds(
    query: string,
    limit = 40
  ): Promise<ApiResponse<Array<{ productId: string }>>> {
    try {
      console.log(
        `🔍 Farfetch: Starting product ID search for "${query}" (limit: ${limit})`
      );

      if (!this.apiKey || this.apiKey === 'no-key-configured') {
        const errorMsg =
          'RapidAPI key not configured. Skipping Farfetch search.';
        console.warn('⚠️ Farfetch API:', errorMsg);

        // Save error log
        this.saveLogToFile(
          { error: errorMsg, apiKey: 'not-configured' },
          query,
          'product-id-search-error'
        );

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // RapidAPI Farfetch search endpoint - using search.php with proper parameters
      const searchParams = new URLSearchParams({
        keyword: query,
        page: '1',
        sort: 'relevance',
        country: 'US',
        currency: 'USD',
      });

      console.log(
        `📡 Farfetch: Making RapidAPI search request with params:`,
        Object.fromEntries(searchParams)
      );

      const response = await this.makeRequest(
        `/search.php?${searchParams.toString()}`
      );

      // Save raw response
      this.saveLogToFile(response, query, 'rapidapi-search-response');

      if (!response.success) {
        console.warn('⚠️ Farfetch API request failed:', response.error);
        this.saveLogToFile(
          { error: response.error, success: false },
          query,
          'rapidapi-search-error'
        );
        return {
          success: false,
          error: response.error || 'Farfetch RapidAPI request failed',
          source: this.source,
        };
      }

      const data = response.data as any;

      // Farfetch API returns data in structure: data[0].entries[]
      let products = [];
      if (Array.isArray(data) && data.length > 0 && data[0].entries) {
        products = data[0].entries;
      } else if (data.products || data.items || data.results) {
        products = data.products || data.items || data.results || [];
      }

      // If it's a single product, wrap it in an array
      if (data && !Array.isArray(products) && typeof products === 'object') {
        products = [products];
      }

      console.log(
        `📥 Farfetch: Received ${products.length} products from RapidAPI search for "${query}"`
      );

      // Save products data
      this.saveLogToFile(products, query, 'rapidapi-search-products');

      if (!Array.isArray(products) || products.length === 0) {
        const errorMsg = 'No products found from Farfetch RapidAPI search';
        this.saveLogToFile(
          { error: errorMsg, products: [], rawData: data },
          query,
          'no-products-error'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Extract product IDs from products
      const productIds = products
        .slice(0, limit)
        .map((product: any) => ({
          productId:
            product.id || product.product_id || product.productId || '',
        }))
        .filter(
          (item: any) =>
            item.productId && item.productId.toString().trim() !== ''
        );

      console.log(
        `🔗 Farfetch: Extracted ${productIds.length} product IDs from ${products.length} products`
      );

      // Save extracted product IDs
      this.saveLogToFile(productIds, query, 'extracted-product-ids');

      if (productIds.length === 0) {
        const errorMsg = 'No valid product IDs found from Farfetch RapidAPI';
        this.saveLogToFile(
          { error: errorMsg, productIds: [] },
          query,
          'no-product-ids-error'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      console.log(
        `✅ Farfetch: Found ${productIds.length} valid product IDs from RapidAPI`
      );
      return {
        success: true,
        data: productIds,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Farfetch product ID extraction error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      this.saveLogToFile(
        {
          error: errorMsg,
          stack: error instanceof Error ? error.stack : undefined,
        },
        query,
        'product-id-extraction-exception'
      );
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  async searchProducts(query: string, limit = 20): Promise<ApiResponse<any[]>> {
    try {
      console.log(
        `🔍 Farfetch: Starting product search for "${query}" (limit: ${limit})`
      );

      if (!this.apiKey || this.apiKey === 'no-key-configured') {
        const errorMsg =
          'RapidAPI key not configured. Skipping Farfetch search.';
        console.warn('⚠️ Farfetch API:', errorMsg);

        // Save error log
        this.saveLogToFile(
          { error: errorMsg, apiKey: 'not-configured' },
          query,
          'product-search-error'
        );

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Step 1: Get product IDs from search
      console.log(`📡 Farfetch: Getting product IDs from RapidAPI search...`);
      const productIdsResponse = await this.getFarfetchProductIds(query, limit);

      if (!productIdsResponse.success || !productIdsResponse.data) {
        const errorMsg =
          productIdsResponse.error ||
          'Failed to get Farfetch product IDs from RapidAPI';
        console.error('❌ Farfetch:', errorMsg);
        this.saveLogToFile(
          { error: errorMsg, productIdsResponse },
          query,
          'product-ids-fetch-error'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const productIds = productIdsResponse.data;
      console.log(
        `🔍 Farfetch: Starting to get details for ${productIds.length} products using RapidAPI product details...`
      );

      // Save product IDs to process
      this.saveLogToFile(productIds, query, 'product-ids-to-process');

      // Get product details for each ID using RapidAPI product.php endpoint
      const products = [];
      const batchSize = 5; // Process in small batches
      const totalBatches = Math.ceil(productIds.length / batchSize);

      console.log(
        `📦 Farfetch: Processing ${totalBatches} batches of ${batchSize} product IDs each`
      );

      for (let i = 0; i < productIds.length; i += batchSize) {
        const batch = productIds.slice(i, i + batchSize);
        const batchNumber = Math.floor(i / batchSize) + 1;

        console.log(
          `🔄 Farfetch: Processing batch ${batchNumber}/${totalBatches} (${batch.length} product IDs)`
        );

        const batchPromises = batch.map(async (item, index) => {
          try {
            console.log(
              `🔍 Farfetch: Getting details for product ${i + index + 1}/${productIds.length}: ID ${item.productId}`
            );

            // Use RapidAPI product details endpoint
            const productParams = new URLSearchParams({
              product_id: item.productId,
              country: 'US',
              currency: 'USD',
            });

            const response = await this.makeRequest(
              `/product.php?${productParams.toString()}`
            );

            // Save individual product details response
            this.saveLogToFile(
              {
                productId: item.productId,
                batchNumber,
                index: i + index + 1,
                response,
              },
              query,
              `product-details-batch-${batchNumber}-item-${i + index + 1}`
            );

            if (response.success && response.data) {
              const productData = response.data as any;

              const product = {
                name:
                  productData.name || productData.title || 'Farfetch Product',
                description:
                  productData.description ||
                  productData.short_description ||
                  '',
                category: 'Fashion',
                price: this.parsePrice(
                  productData.price ||
                    productData.sale_price ||
                    productData.original_price ||
                    '0'
                ),
                brand: productData.brand || productData.designer || 'Farfetch',
                link:
                  productData.url ||
                  productData.product_url ||
                  `https://www.farfetch.com/shopping/item/${item.productId}`,
                image:
                  productData.image ||
                  productData.images?.[0] ||
                  productData.thumbnail ||
                  '',
                rating: this.parseRating(
                  productData.rating || productData.average_rating || '0'
                ),
                reviews: this.parseReviews(
                  productData.reviews_count || productData.review_count || '0'
                ),
                source: 'farfetch',
                rawData: {
                  productId: item.productId,
                  designer:
                    productData.brand || productData.designer || 'Farfetch',
                  retailer: 'Farfetch',
                  linkSource: 'farfetch_api',
                  isDirectRetailerLink: true,
                  retailerName: 'Farfetch',
                  originalPrice: this.parsePrice(
                    productData.original_price || '0'
                  ),
                  salePrice: this.parsePrice(productData.sale_price || '0'),
                  discount: productData.discount || '',
                  availability: productData.availability || 'in_stock',
                },
              };

              console.log(
                `✅ Farfetch: Successfully got product details: ${product.name} - $${product.price}`
              );
              return product;
            } else {
              console.log(
                `❌ Farfetch: Failed to get product details for ID ${item.productId}: ${response.error || 'Unknown error'}`
              );
              return null;
            }
          } catch (error) {
            console.error(
              `❌ Farfetch: Error getting product details for ID ${item.productId}:`,
              error
            );
            this.saveLogToFile(
              {
                productId: item.productId,
                error: error instanceof Error ? error.message : 'Unknown error',
                batchNumber,
              },
              query,
              `product-details-error-batch-${batchNumber}`
            );
            return null;
          }
        });

        const batchResults = await Promise.all(batchPromises);
        const validProducts = batchResults.filter(
          (product) => product !== null
        );
        products.push(...validProducts);

        console.log(
          `📦 Farfetch: Batch ${batchNumber}/${totalBatches} completed - ${validProducts.length} products processed`
        );

        // Save batch results
        this.saveLogToFile(
          {
            batchNumber,
            totalBatches,
            batchSize: batch.length,
            validProducts: validProducts.length,
            products: validProducts,
          },
          query,
          `batch-results-${batchNumber}`
        );

        // Small delay between batches
        if (i + batchSize < productIds.length) {
          console.log(`⏳ Farfetch: Waiting 1 second before next batch...`);
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      console.log(
        `📊 Farfetch: Product details processing completed - ${products.length} total products found`
      );

      // Save final results
      this.saveLogToFile(
        {
          totalProducts: products.length,
          totalProductIds: productIds.length,
          successRate: `${((products.length / productIds.length) * 100).toFixed(1)}%`,
          products,
        },
        query,
        'final-results'
      );

      if (products.length === 0) {
        const errorMsg =
          'No valid products found after processing Farfetch product details';
        console.error('❌ Farfetch:', errorMsg);
        this.saveLogToFile(
          { error: errorMsg, productIds: productIds.length },
          query,
          'no-products-final'
        );
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      console.log(
        `✅ Farfetch: Successfully processed ${products.length} products using RapidAPI product details API`
      );
      return {
        success: true,
        data: products,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Farfetch search error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Farfetch:', errorMsg);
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
   * Parse price from string to number
   */
  private parsePrice(price: string | number): number {
    if (typeof price === 'number') return price;
    if (typeof price === 'string') {
      const cleaned = price.replace(/[^0-9.-]/g, '');
      const parsed = parseFloat(cleaned);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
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

  /**
   * Parse reviews count from string to number
   */
  private parseReviews(reviews: string | number): number {
    if (typeof reviews === 'number') return reviews;
    if (typeof reviews === 'string') {
      const parsed = parseInt(reviews);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }
}
