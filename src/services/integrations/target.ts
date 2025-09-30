import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class TargetApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.TARGET_RAPIDAPI_KEY || 'no-key-configured';

    // RapidAPI Target endpoint
    super(
      'https://target-com-shopping-api.p.rapidapi.com',
      apiKey,
      'target',
      30000
    );
    this.rapidApiHost = 'target-com-shopping-api.p.rapidapi.com';
  }

  protected addAuthentication(config: any): void {
    // RapidAPI uses specific headers for authentication
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
    };
  }

  async searchProducts(query: string, limit = 25): Promise<ApiResponse<any[]>> {
    try {
      if (
        !this.apiKey ||
        this.apiKey === 'your_target_rapidapi_key_here' ||
        this.apiKey === 'no-key-configured'
      ) {
        const errorMsg =
          'Target RapidAPI key not configured or inactive. Skipping Target search.';
        console.warn('⚠️ Target API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // RapidAPI Target search endpoint
      const searchParams = new URLSearchParams({
        store_id: '1122', // Default store ID
        keyword: query,
        count: Math.min(limit, 50).toString(), // Max 50 per request
        offset: '0',
      });

      const response = await this.makeRequest(
        `/product_search?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Target API request failed: ${response.error}`;
        console.warn('⚠️ Target API:', errorMsg);

        // If it's a permission/subscription error, provide helpful message
        if (
          response.error?.includes('forbidden') ||
          response.error?.includes('permission')
        ) {
          console.warn(
            '⚠️ Target API: Check your RapidAPI subscription at https://rapidapi.com/ajmorenodelarosa/api/target-com-shopping-api'
          );
        }

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;

      // Target API returns products in data.data.search.products
      const targetItems =
        data?.data?.search?.products ||
        data?.data?.products ||
        data?.products ||
        [];

      console.log(
        '🔍 Target: Found',
        Array.isArray(targetItems) ? targetItems.length : 0,
        'products'
      );

      if (!Array.isArray(targetItems)) {
        console.warn('⚠️ Target: Response data is not an array:', {
          dataType: typeof targetItems,
          dataKeys: targetItems ? Object.keys(targetItems) : [],
        });

        const errorMsg = `Unexpected response format from Target API`;
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (targetItems.length === 0) {
        const errorMsg = 'No Target items found for this query';
        console.warn('⚠️ Target:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Convert Target API results to our product format
      const products = targetItems
        .slice(0, limit)
        .map((item: any, index: number) => {
          // Extract price - Target API structure
          const price =
            item.price?.current?.value ||
            item.price?.reg?.value ||
            item.price?.current_retail ||
            item.price ||
            0;

          // Extract image - Target API structure
          const imageUrl =
            item.item?.enrichment?.images?.primary_image_url ||
            item.item?.images?.[0]?.base_url ||
            item.images?.[0]?.url ||
            item.image ||
            '';

          // Extract brand
          const brand =
            item.item?.product_brand?.name ||
            item.brand?.name ||
            item.brand ||
            'Target';

          // Extract rating and reviews
          const rating =
            item.ratings_and_reviews?.statistics?.rating?.average || 0;
          const reviews =
            item.ratings_and_reviews?.statistics?.rating?.count || 0;

          // Extract title
          const title =
            item.item?.product_description?.title ||
            item.title ||
            item.name ||
            `Target Item ${index + 1}`;

          // Build description
          let description = brand !== 'Target' ? `By ${brand}` : '';
          if (item.item?.product_description?.bullet_description?.[0]) {
            description += `${description ? ' • ' : ''}${item.item.product_description.bullet_description[0]}`;
          }

          // Extract URL
          const productUrl =
            item.item?.enrichment?.buy_url ||
            item.url ||
            (item.tcin
              ? `https://www.target.com/p/-/A-${item.tcin}`
              : 'https://www.target.com');

          return {
            name: title,
            description: description || 'Available at Target',
            category: this.categorizeProduct(query),
            price: typeof price === 'number' ? price : this.parsePrice(price),
            brand: brand,
            link: productUrl,
            image: imageUrl,
            rating: rating,
            reviews: reviews,
            source: 'target',
            rawData: {
              brand: brand,
              retailer: 'Target',
              linkSource: 'target_direct',
              isDirectRetailerLink: true,
              retailerName: 'Target',
              tcin: item.tcin || '',
              originalData: item,
            },
          };
        });

      // Filter out products without valid data
      const validProducts = products.filter((product) => {
        const hasImage = product.image && product.image.trim() !== '';
        const hasLink = product.link && product.link.trim() !== '';
        const hasValidLink = hasLink && product.link.includes('target.com');
        const hasPrice = product.price > 0;
        return hasImage && hasValidLink && hasPrice;
      });

      console.log(
        `✅ Target: Sending ${validProducts.length} products to frontend`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No Target items found with valid images, links, and prices',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Target API error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Target API:', errorMsg);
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
      'Apple',
      'Samsung',
      'Nintendo',
      'PlayStation',
      'Xbox',
      'Nike',
      'Adidas',
      'Lego',
      'Barbie',
      'Fisher-Price',
      'Hasbro',
      'Crayola',
      'Dyson',
      'KitchenAid',
      'Cuisinart',
      'Ninja',
      'Instant Pot',
      'Keurig',
      'Bissell',
      'Shark',
      'iRobot',
      'Roomba',
      'GE',
      'Whirlpool',
      'LG',
      'Sony',
      'Bose',
      'JBL',
      'Beats',
      'Fitbit',
      'Garmin',
      'Canon',
      'Nikon',
    ];

    for (const brand of commonBrands) {
      if (title.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }

    return 'Unknown';
  }

  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();

    if (
      lowerQuery.includes('shoe') ||
      lowerQuery.includes('sneaker') ||
      lowerQuery.includes('boot') ||
      lowerQuery.includes('sandal')
    ) {
      return 'Shoes';
    } else if (
      lowerQuery.includes('electronics') ||
      lowerQuery.includes('tv') ||
      lowerQuery.includes('phone') ||
      lowerQuery.includes('tablet') ||
      lowerQuery.includes('laptop')
    ) {
      return 'Electronics';
    } else if (
      lowerQuery.includes('toy') ||
      lowerQuery.includes('game') ||
      lowerQuery.includes('lego') ||
      lowerQuery.includes('doll')
    ) {
      return 'Toys & Games';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('furniture') ||
      lowerQuery.includes('decor')
    ) {
      return 'Home & Furniture';
    } else if (
      lowerQuery.includes('kitchen') ||
      lowerQuery.includes('appliance')
    ) {
      return 'Kitchen & Appliances';
    } else if (
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('dress') ||
      lowerQuery.includes('pant')
    ) {
      return 'Clothing';
    } else if (
      lowerQuery.includes('beauty') ||
      lowerQuery.includes('makeup') ||
      lowerQuery.includes('skincare')
    ) {
      return 'Beauty';
    } else if (
      lowerQuery.includes('book') ||
      lowerQuery.includes('movie') ||
      lowerQuery.includes('music')
    ) {
      return 'Entertainment';
    } else {
      return 'General';
    }
  }
}
