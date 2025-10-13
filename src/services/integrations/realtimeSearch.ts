import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';
import * as fs from 'fs';
import * as path from 'path';

export interface RealtimeSearchParams {
  q: string;
  country?: string;
  language?: string;
  page?: number;
  limit?: number;
  sort_by?: 'BEST_MATCH' | 'LOWEST_PRICE' | 'HIGHEST_PRICE';
  min_price?: string;
  max_price?: string;
  product_condition?: 'ANY' | 'NEW' | 'USED' | 'REFURBISHED';
  stores?: string;
  free_returns?: boolean;
  free_shipping?: boolean;
  on_sale?: boolean;
  shoprs?: string;
  return_filters?: boolean;
}

export interface RealtimeProduct {
  product_id: string;
  product_title: string;
  price: string;
  original_price?: string;
  product_offer_page_url: string;
  on_sale: boolean;
  discount_percent?: string;
  product_photo: string;
  store_name: string;
  store_favicon: string;
  product_rating?: number | null;
  product_num_reviews?: number | null;
  shipping: string;
}

export class RealtimeSearchIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.REAL_SEARCH_RAPID_API || 'no-key-configured';
    super(
      'https://real-time-product-search.p.rapidapi.com',
      apiKey,
      'realtime-search',
      30000
    );
    this.rapidApiHost = 'real-time-product-search.p.rapidapi.com';

    // Logging disabled - no longer creating logs directory
  }

  /**
   * Ensure logs directory exists
   */
  private ensureLogsDirectory(): void {
    // Logging disabled - no longer creating logs directory
  }

  protected addAuthentication(config: any): void {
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
    // Logging disabled - no longer saving logs to files
  }

  /**
   * Search products using Real-Time Product Search API
   */
  async searchProducts(
    query: string,
    params: Partial<RealtimeSearchParams> = {}
  ): Promise<ApiResponse<RealtimeProduct[]>> {
    try {
      console.log(`🔍 Realtime Search: Starting search for "${query}"`);

      if (!this.apiKey || this.apiKey === 'no-key-configured') {
        const errorMsg =
          'Real-Time Search RapidAPI key not configured. Skipping search.';
        console.warn('⚠️ Realtime Search API:', errorMsg);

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

      // Build search parameters
      const searchParams: RealtimeSearchParams = {
        q: query,
        country: params.country || 'us',
        language: params.language || 'en',
        page: params.page || 1,
        limit: params.limit || 75, // Use the provided limit or default to 75
        sort_by: params.sort_by || 'BEST_MATCH',
        product_condition: params.product_condition || 'NEW',
        return_filters: params.return_filters || false,
        ...params, // Override with any additional params
      };

      console.log('🔍 Debug - Realtime Search Params:', {
        originalParams: params,
        finalLimit: searchParams.limit,
        query: searchParams.q,
      });

      // Remove undefined values and convert to URL search params
      const cleanParams = Object.fromEntries(
        Object.entries(searchParams).filter(([_, value]) => value !== undefined)
      );

      const urlParams = new URLSearchParams();
      Object.entries(cleanParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlParams.append(key, value.toString());
        }
      });

      console.log(
        `📡 Realtime Search: Making API request with params:`,
        cleanParams
      );

      console.log('🔍 Debug - Final limit being sent:', cleanParams.limit);

      const response = await this.makeRequest(
        `/search-light-v2?${urlParams.toString()}`
      );

      // Save raw response
      this.saveLogToFile(response, query, 'api-response');

      if (!response.success) {
        console.warn('⚠️ Realtime Search API request failed:', response.error);
        this.saveLogToFile(
          { error: response.error, success: false },
          query,
          'api-error'
        );
        return {
          success: false,
          error: response.error || 'Realtime Search API request failed',
          source: this.source,
        };
      }

      const data = response.data as any;

      // Extract products from response
      let products: RealtimeProduct[] = [];

      if (data && data.data && data.data.products) {
        products = data.data.products;
      } else if (data && data.products) {
        products = data.products;
      }

      console.log(
        `📥 Realtime Search: Received ${products.length} products for "${query}"`
      );

      // Debug: Log the actual API response structure
      console.log('🔍 Debug - API Response structure:', {
        hasData: !!data,
        hasDataData: !!(data && data.data),
        hasDataProducts: !!(data && data.data && data.data.products),
        hasProducts: !!(data && data.products),
        dataKeys: data ? Object.keys(data) : [],
        dataDataKeys: data && data.data ? Object.keys(data.data) : [],
      });

      // Save products data
      this.saveLogToFile(products, query, 'products');

      if (!Array.isArray(products) || products.length === 0) {
        const errorMsg = 'No products found from Realtime Search API';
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

      console.log(
        `✅ Realtime Search: Successfully found ${products.length} products`
      );
      return {
        success: true,
        data: products,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Realtime Search error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Realtime Search:', errorMsg);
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
   * Search products with pagination support
   */
  async searchProductsPaginated(
    query: string,
    params: {
      page?: number;
      limit?: number;
      country?: string;
      language?: string;
      sort_by?: string;
      product_condition?: string;
      return_filters?: boolean;
    } = {}
  ): Promise<{
    success: boolean;
    data?: any[];
    totalAvailable?: number;
    currentPage?: number;
    hasMore?: boolean;
    error?: string;
    source: string;
  }> {
    try {
      console.log(
        `🔍 Realtime Search: Starting paginated search for "${query}" (page ${params.page || 1})`
      );

      const searchParams: RealtimeSearchParams = {
        q: query,
        country: params.country || 'us',
        language: params.language || 'en',
        page: params.page || 1,
        limit: params.limit || 30, // Default to 30 for pagination
        sort_by: (params.sort_by as any) || 'BEST_MATCH',
        product_condition: (params.product_condition as any) || 'NEW',
        return_filters: params.return_filters || false,
        ...params,
      };

      console.log('🔍 Debug - Paginated Search Params:', {
        query: searchParams.q,
        page: searchParams.page,
        limit: searchParams.limit,
      });

      // Remove undefined values and convert to URL search params
      const cleanParams = Object.fromEntries(
        Object.entries(searchParams).filter(([_, value]) => value !== undefined)
      );

      const urlParams = new URLSearchParams();
      Object.entries(cleanParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlParams.append(key, String(value));
        }
      });

      console.log(
        '🔍 Debug - Final paginated limit being sent:',
        cleanParams.limit
      );

      const response = await this.makeRequest(
        `/search-light-v2?${urlParams.toString()}`
      );

      if (!response.success) {
        return {
          success: false,
          error: response.error,
          source: this.source,
        };
      }

      console.log('🔍 Debug - Paginated API Response structure:', {
        hasData: !!response.data,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
        dataKeys: response.data ? Object.keys(response.data) : [],
      });

      // Handle different response structures
      let productsData: any[] = [];
      if (Array.isArray(response.data)) {
        productsData = response.data;
      } else if (response.data && typeof response.data === 'object') {
        // Check if data has a products array (like the original API)
        const responseData = response.data as any;
        if (responseData.data && Array.isArray(responseData.data.products)) {
          productsData = responseData.data.products;
        } else if (
          responseData.products &&
          Array.isArray(responseData.products)
        ) {
          productsData = responseData.products;
        } else {
          console.error('❌ Unexpected response structure:', response.data);
          return {
            success: false,
            error: 'Unexpected API response structure',
            source: this.source,
          };
        }
      }

      const products = productsData.map((product: any) =>
        this.convertToStandardProduct(product)
      );

      // Estimate total available products (API doesn't provide exact total)
      const estimatedTotal = Math.min(products.length * 10, 1000); // Conservative estimate
      const hasMore =
        products.length === searchParams.limit && searchParams.page! < 10;

      console.log(
        `✅ Realtime Search: Found ${products.length} products on page ${searchParams.page}`
      );

      return {
        success: true,
        data: products,
        totalAvailable: estimatedTotal,
        currentPage: searchParams.page,
        hasMore,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Realtime Search paginated error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Realtime Search Paginated:', errorMsg);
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
  private parseRating(rating: string | number | null): number {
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
  private parseReviews(reviews: string | number | null): number {
    if (typeof reviews === 'number') return reviews;
    if (typeof reviews === 'string') {
      const parsed = parseInt(reviews);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }

  /**
   * Convert RealtimeProduct to standard Product format
   */
  convertToStandardProduct(realtimeProduct: RealtimeProduct): any {
    return {
      name: realtimeProduct.product_title,
      price: this.parsePrice(realtimeProduct.price),
      image: realtimeProduct.product_photo,
      link: realtimeProduct.product_offer_page_url,
      rating: this.parseRating(realtimeProduct.product_rating || 0),
      reviews: this.parseReviews(realtimeProduct.product_num_reviews || 0),
      websiteIconUrl: realtimeProduct.store_favicon,
      discount: realtimeProduct.discount_percent
        ? parseFloat(realtimeProduct.discount_percent)
        : undefined,
      source: 'realtime-search',
    };
  }
}
