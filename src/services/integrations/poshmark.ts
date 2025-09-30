import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class PoshmarkApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.POSHMARK_RAPIDAPI_KEY || 'no-key-configured';

    // RapidAPI Poshmark endpoint
    super('https://poshmark.p.rapidapi.com', apiKey, 'poshmark', 30000);
    this.rapidApiHost = 'poshmark.p.rapidapi.com';
  }

  protected addAuthentication(config: any): void {
    // RapidAPI uses specific headers for authentication
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
      'Accept-Encoding': 'gzip, deflate',
    };
  }

  async searchProducts(query: string, limit = 20): Promise<ApiResponse<any[]>> {
    try {
      if (
        !this.apiKey ||
        this.apiKey === 'your_poshmark_rapidapi_key_here' ||
        this.apiKey === 'no-key-configured'
      ) {
        const errorMsg =
          'Poshmark RapidAPI key not configured or inactive. Skipping Poshmark search.';
        console.warn('⚠️ Poshmark API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // RapidAPI Poshmark search endpoint
      const searchParams = new URLSearchParams({
        query: query,
        domain: 'com',
      });

      const response = await this.makeRequest(
        `/search?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Poshmark API request failed: ${response.error}`;
        console.warn('⚠️ Poshmark API:', errorMsg);

        // If it's a permission/subscription error, provide helpful message
        if (
          response.error?.includes('forbidden') ||
          response.error?.includes('permission')
        ) {
          console.warn(
            '⚠️ Poshmark API: Check your RapidAPI subscription at https://rapidapi.com/apidojo/api/poshmark'
          );
        }

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;
      const poshmarkItems = data.items || data.data || [];

      if (!Array.isArray(poshmarkItems)) {
        const errorMsg = `Expected items to be an array, got ${typeof poshmarkItems}`;
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (poshmarkItems.length === 0) {
        const errorMsg = 'No Poshmark items found for this query';
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Convert Poshmark API results to our product format
      const products = poshmarkItems
        .slice(0, limit)
        .map((item: any, index: number) => {
          // Extract price
          const price = item.price_amount?.val
            ? parseFloat(item.price_amount.val) / 100 // Convert cents to dollars
            : item.price
              ? this.parsePrice(item.price)
              : 0;

          // Extract image
          const imageUrl =
            item.picture?.url ||
            item.pictures?.[0]?.url ||
            item.pic_url ||
            item.image ||
            '';

          // Extract seller
          const seller =
            item.creator?.username ||
            item.seller?.username ||
            'Poshmark Seller';

          // Extract size and brand
          const size = item.size_obj?.display || item.size || '';
          const brand = item.brand || this.extractBrand(item.title || '');

          // Extract condition
          const condition = item.condition || 'Pre-owned';

          return {
            name: item.title || `Poshmark Item ${index + 1}`,
            description: `${condition}${size ? ` - Size: ${size}` : ''} - Seller: ${seller}`,
            category: this.categorizeProduct(query),
            price: price,
            brand: brand,
            link:
              item.share_url ||
              item.url ||
              `https://poshmark.com/listing/${item.id || ''}`,
            image: imageUrl,
            rating: 0, // Poshmark doesn't provide ratings
            reviews: 0,
            source: 'poshmark',
            rawData: {
              seller: seller,
              size: size,
              condition: condition,
              department: item.department || '',
              linkSource: 'poshmark_direct',
              isDirectRetailerLink: true,
              retailerName: 'Poshmark',
            },
          };
        });

      // Filter out products without valid data
      const validProducts = products.filter((product) => {
        const hasImage = product.image && product.image.trim() !== '';
        const hasLink = product.link && product.link.trim() !== '';
        const hasValidLink = hasLink && product.link.includes('poshmark.com');
        return hasImage && hasValidLink;
      });

      console.log(
        `✅ Poshmark: Sending ${validProducts.length} products to frontend`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No Poshmark items found with valid images and links',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Poshmark API error: ${error instanceof Error ? error.message : 'Unknown error'}`;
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

    // Handle various price formats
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
      'Gucci',
      'Prada',
      'Louis Vuitton',
      'Chanel',
      'Coach',
      'Michael Kors',
      'Kate Spade',
      'Tory Burch',
      'Burberry',
      'Versace',
      'Zara',
      'H&M',
      'Forever 21',
      'Gap',
      'Old Navy',
      'Banana Republic',
      'J.Crew',
      'Madewell',
      'Anthropologie',
      'Free People',
      'Urban Outfitters',
      'Lululemon',
      'Athleta',
      'Nordstrom',
      "Macy's",
      'Target',
      'Under Armour',
      'Reebok',
      'New Balance',
    ];

    for (const brand of commonBrands) {
      if (title.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }

    return 'Poshmark';
  }

  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();

    if (
      lowerQuery.includes('dress') ||
      lowerQuery.includes('gown') ||
      lowerQuery.includes('skirt')
    ) {
      return 'Dresses & Skirts';
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('coat') ||
      lowerQuery.includes('blazer')
    ) {
      return 'Outerwear';
    } else if (
      lowerQuery.includes('shoe') ||
      lowerQuery.includes('sneaker') ||
      lowerQuery.includes('boot') ||
      lowerQuery.includes('heel')
    ) {
      return 'Shoes';
    } else if (
      lowerQuery.includes('bag') ||
      lowerQuery.includes('purse') ||
      lowerQuery.includes('handbag') ||
      lowerQuery.includes('backpack')
    ) {
      return 'Bags';
    } else if (
      lowerQuery.includes('jewelry') ||
      lowerQuery.includes('necklace') ||
      lowerQuery.includes('bracelet') ||
      lowerQuery.includes('earring')
    ) {
      return 'Jewelry';
    } else if (
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('blouse') ||
      lowerQuery.includes('top') ||
      lowerQuery.includes('tee')
    ) {
      return 'Tops';
    } else if (
      lowerQuery.includes('pant') ||
      lowerQuery.includes('jean') ||
      lowerQuery.includes('trouser')
    ) {
      return 'Bottoms';
    } else if (
      lowerQuery.includes('watch') ||
      lowerQuery.includes('sunglasses') ||
      lowerQuery.includes('scarf') ||
      lowerQuery.includes('belt')
    ) {
      return 'Accessories';
    } else {
      return 'Fashion';
    }
  }
}
