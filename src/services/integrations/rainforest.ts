import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class RainforestApiIntegration extends BaseApiIntegration {
  constructor() {
    const apiKey = process.env.RAINFOREST_API_KEY;
    if (!apiKey) {
      throw new Error('RAINFOREST_API_KEY environment variable is required');
    }

    // Increase timeout to 30 seconds for Rainforest API
    super('https://api.rainforestapi.com', apiKey, 'rainforest', 30000);
  }

  protected addAuthentication(_config: any): void {
    // Rainforest API uses query parameters for authentication
  }

  async searchProducts(query: string, limit = 25): Promise<ApiResponse<any[]>> {
    try {
      console.log(
        `🔍 Rainforest API: Starting Amazon search for "${query}" with limit ${limit}`
      );

      if (!this.apiKey || this.apiKey === 'your_rainforest_key_here') {
        const errorMsg =
          'Rainforest API key not configured. Please add RAINFOREST_API_KEY to .env.local';
        console.error('❌ Rainforest API Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Search Amazon products using Rainforest API - Rainforest returns ~48 results per page
      const searchParams = new URLSearchParams({
        api_key: this.apiKey,
        type: 'search',
        amazon_domain: 'amazon.com',
        search_term: query,
        page: '1',
      });

      console.log(
        `📡 Rainforest API: Making request to /request?${searchParams.toString()}`
      );

      const response = await this.makeRequest(
        `/request?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Rainforest API request failed: ${response.error}`;
        console.error('❌ Rainforest API Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;
      const amazonProducts = data.search_results || [];

      console.log(
        `🔍 Rainforest API: Amazon products found: ${amazonProducts.length}`
      );

      if (!Array.isArray(amazonProducts)) {
        const errorMsg = `Expected search_results to be an array, got ${typeof amazonProducts}`;
        console.error('❌ Rainforest API Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (amazonProducts.length === 0) {
        const errorMsg = 'No Amazon products found for this query';
        console.warn('⚠️ Rainforest API Warning:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Convert Rainforest API results to our product format
      const products = amazonProducts
        .slice(0, limit)
        .map((item: any, index: number) => {
          console.log(
            `🔍 Rainforest API: Processing product ${index + 1}: ${item.title?.substring(0, 50)}...`
          );

          // Amazon product link
          const productLink =
            item.link || `https://www.amazon.com/dp/${item.asin}` || '';

          // Extract price
          const price = item.price?.value
            ? item.price.value
            : item.price?.raw
              ? this.parsePrice(item.price.raw)
              : 0;

          // Extract rating
          const rating = item.rating || 0;

          // Extract reviews count
          const reviews = item.ratings_total || 0;

          return {
            name: item.title || `Amazon Product ${index + 1}`,
            description: item.description || '',
            category: this.categorizeProduct(query),
            price: price,
            brand: this.extractBrand(item.title || ''),
            link: productLink,
            image: item.image || item.thumbnail || '',
            rating: rating,
            reviews: reviews,
            source: 'rainforest',
            rawData: {
              asin: item.asin,
              isPrime: item.is_prime || false,
              inStock: item.is_best_seller || true,
              position: item.position,
              linkSource: 'amazon_direct',
              isDirectRetailerLink: true,
              retailerName: 'Amazon',
            },
          };
        });

      // Filter out products without valid data
      const validProducts = products.filter((product) => {
        const hasImage = product.image && product.image.trim() !== '';
        const hasLink = product.link && product.link.trim() !== '';
        const hasValidLink =
          hasLink &&
          (product.link.includes('amazon.com') ||
            product.link.includes('amzn.'));
        return hasImage && hasValidLink;
      });

      console.log(`\n📊 RAINFOREST API SUMMARY:`);
      console.log(`   Amazon Search Results: ${amazonProducts.length}`);
      console.log(`   Products Processed: ${products.length}`);
      console.log(`   Valid Products: ${validProducts.length}`);
      console.log(
        `   Success Rate: ${products.length > 0 ? ((validProducts.length / products.length) * 100).toFixed(1) : '0'}%`
      );
      console.log(`   Estimated Cost: ~$0.005 (1 API call)\n`);

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No Amazon products found with valid images and links',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Rainforest API error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Rainforest API Error:', errorMsg);
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  private parsePrice(priceStr: string | number | undefined): number {
    if (!priceStr) return 0;

    if (typeof priceStr === 'number') {
      return priceStr;
    }

    // Handle various price formats: "$12.99", "12.99", "$12,999.99", etc.
    const cleaned = priceStr.replace(/[$,]/g, '');
    const match = cleaned.match(/(\d+\.?\d*)/);
    if (match) {
      return parseFloat(match[1]);
    }
    return 0;
  }

  private extractBrand(title: string): string {
    const commonBrands = [
      'Nike',
      'Adidas',
      'Puma',
      'Under Armour',
      'Reebok',
      'New Balance',
      'Apple',
      'Samsung',
      'Sony',
      'Bose',
      'JBL',
      'Canon',
      'Nikon',
      'Dell',
      'HP',
      'Lenovo',
      'Asus',
      'Acer',
      'Microsoft',
      'LG',
      'Panasonic',
      'Philips',
      'Amazon',
      'Basics',
      'Kindle',
      'Echo',
      'Fire',
    ];

    for (const brand of commonBrands) {
      if (title.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }

    // Try to extract first word as brand
    const words = title.split(' ');
    if (words.length > 0 && words[0].length > 2) {
      return words[0];
    }

    return 'Amazon';
  }

  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();

    if (lowerQuery.includes('phone') || lowerQuery.includes('mobile')) {
      return 'Electronics';
    } else if (
      lowerQuery.includes('headphone') ||
      lowerQuery.includes('earbud') ||
      lowerQuery.includes('audio')
    ) {
      return 'Audio';
    } else if (
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('computer')
    ) {
      return 'Computers';
    } else if (lowerQuery.includes('camera') || lowerQuery.includes('photo')) {
      return 'Cameras';
    } else if (
      lowerQuery.includes('watch') ||
      lowerQuery.includes('timepiece')
    ) {
      return 'Watches';
    } else if (lowerQuery.includes('shoe') || lowerQuery.includes('footwear')) {
      return 'Footwear';
    } else if (
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('apparel')
    ) {
      return 'Apparel';
    } else if (lowerQuery.includes('book')) {
      return 'Books';
    } else if (lowerQuery.includes('toy') || lowerQuery.includes('game')) {
      return 'Toys & Games';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('furniture')
    ) {
      return 'Home & Garden';
    } else if (lowerQuery.includes('kitchen')) {
      return 'Kitchen';
    } else {
      return 'General';
    }
  }
}
