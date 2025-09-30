import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class SephoraApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.SEPHORA_RAPIDAPI_KEY || 'no-key-configured';

    super(
      'https://real-time-sephora-api.p.rapidapi.com',
      apiKey,
      'sephora',
      30000
    );
    this.rapidApiHost = 'real-time-sephora-api.p.rapidapi.com';
  }

  protected addAuthentication(config: any): void {
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
    };
  }

  async searchProducts(query: string, limit = 30): Promise<ApiResponse<any[]>> {
    try {
      if (!this.apiKey || this.apiKey === 'no-key-configured') {
        const errorMsg =
          'Sephora RapidAPI key not configured. Skipping Sephora search.';
        console.warn('⚠️ Sephora API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const searchParams = new URLSearchParams({
        keyword: query,
        sortBy: 'BEST_SELLING',
      });

      const response = await this.makeRequest(
        `/search-by-keyword?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Sephora API request failed: ${response.error}`;
        console.warn('⚠️ Sephora API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;

      console.log('🔍 Sephora API response structure:', {
        hasData: !!data,
        hasProducts: !!data?.products,
        isArray: Array.isArray(data?.products),
        productCount: data?.products?.length || 0,
      });

      const sephoraItems = data?.products || [];

      console.log('🔍 Sephora: Found', sephoraItems.length, 'products');

      if (!Array.isArray(sephoraItems)) {
        return {
          success: false,
          error: 'Unexpected response format from Sephora API',
          source: this.source,
        };
      }

      if (sephoraItems.length === 0) {
        const errorMsg = 'No Sephora items found for this query';
        console.warn('⚠️ Sephora API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const products = sephoraItems
        .slice(0, limit)
        .map((item: any, index: number) => {
          const price = item.currentSku?.listPrice || item.price?.value || 0;
          const imageUrl =
            item.heroImage ||
            item.altImage ||
            item.currentSku?.imageAltText ||
            '';
          const brand = item.brandName || item.brand || 'Sephora';
          const rating = parseFloat(item.rating || '0');
          const reviews = parseInt(item.reviews || '0', 10);
          const productUrl = item.targetUrl
            ? `https://www.sephora.com${item.targetUrl}`
            : `https://www.sephora.com/product/${item.productId}`;

          return {
            name:
              item.displayName ||
              item.productName ||
              `Sephora Item ${index + 1}`,
            description: `By ${brand}${item.currentSku?.skuType ? ' • ' + item.currentSku.skuType : ''}`,
            category: 'Beauty',
            price: typeof price === 'number' ? price : this.parsePrice(price),
            brand: brand,
            link: productUrl,
            image: imageUrl,
            rating: rating,
            reviews: reviews,
            source: 'sephora',
            rawData: {
              brand: brand,
              retailer: 'Sephora',
              linkSource: 'sephora_direct',
              isDirectRetailerLink: true,
              retailerName: 'Sephora',
              originalData: item,
            },
          };
        });

      const validProducts = products.filter((product) => {
        const hasImage = product.image && product.image.trim() !== '';
        const hasLink = product.link && product.link.includes('sephora.com');
        const hasPrice = product.price > 0;
        return hasImage && hasLink && hasPrice;
      });

      console.log(
        `✅ Sephora: Sending ${validProducts.length} products to frontend`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No Sephora items found with valid data',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Sephora API error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Sephora API:', errorMsg);
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  private parsePrice(priceStr: string | number | undefined): number {
    if (!priceStr) return 0;
    if (typeof priceStr === 'number') return priceStr;
    const cleaned = priceStr.replace(/[$,]/g, '');
    const match = cleaned.match(/(\d+\.?\d*)/);
    return match ? parseFloat(match[1]) : 0;
  }
}
