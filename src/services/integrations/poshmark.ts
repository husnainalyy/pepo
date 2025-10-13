import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';
import { ScrapingBeeIntegration } from './scrapingbee';

export class PoshmarkApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;
  private scrapingbee: ScrapingBeeIntegration;

  constructor() {
    const apiKey = process.env.RAPIDAPI_KEY || 'no-key-configured';

    // RapidAPI Poshmark endpoint - CORRECT hostname
    super('https://poshmark-api.p.rapidapi.com', apiKey, 'poshmark', 30000);
    this.rapidApiHost = 'poshmark-api.p.rapidapi.com';
    this.scrapingbee = new ScrapingBeeIntegration();
  }

  protected addAuthentication(config: any): void {
    // RapidAPI uses specific headers for authentication
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
      // Some providers require a User-Agent; add a standard one to avoid 403/2052
      'User-Agent':
        config.headers?.['User-Agent'] ||
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    };
  }

  /**
   * Get just the URLs from Poshmark API (for progressive scraping)
   */
  async getPoshmarkUrls(
    query: string,
    limit = 40
  ): Promise<ApiResponse<Array<{ url: string }>>> {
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
        sort_by: 'relevance_v2', // Relevance sorting for best results
      });

      const response = await this.makeRequest(
        `/search?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Poshmark API request failed: ${response.error}`;
        console.warn('⚠️ Poshmark API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;
      const poshmarkItems = Array.isArray(data)
        ? data
        : data.data || data.items || [];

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

      // Extract just the URLs
      // Extract, validate and dedupe URLs
      const rawUrls: string[] = poshmarkItems
        .filter((item: any) => !!item?.url)
        .map((item: any) => String(item.url));

      const seen = new Set<string>();
      const urls = rawUrls
        .map((u) => this.normalizePoshmarkUrl(u))
        .filter((u) => {
          if (!u || !this.isValidPoshmarkUrl(u)) return false;
          if (seen.has(u)) return false;
          seen.add(u);
          return true;
        })
        .slice(0, limit)
        .map((u) => ({ url: u }));

      return {
        success: true,
        data: urls,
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

  private normalizePoshmarkUrl(input: string): string {
    try {
      const url = new URL(input);
      // Only allow poshmark domains
      if (
        !/\.poshmark\.com$/.test(url.hostname) &&
        url.hostname !== 'poshmark.com'
      ) {
        return '';
      }
      // Remove tracking/query params
      url.search = '';
      url.hash = '';
      return url.toString();
    } catch (_) {
      return '';
    }
  }

  private isValidPoshmarkUrl(input: string): boolean {
    try {
      const url = new URL(input);
      const path = url.pathname.toLowerCase();
      // Exclude search/category/listing pages without item ID
      const isCategory =
        path.includes('/category/') ||
        path.startsWith('/search') ||
        path.startsWith('/browse') ||
        path.endsWith('/closet') ||
        path.includes('/listings') ||
        path.endsWith('/shop') ||
        path.endsWith('/women') ||
        path.endsWith('/men') ||
        path.endsWith('/kids');

      if (isCategory) return false;

      // Accept concrete item patterns
      const productPatterns = [
        /^\/listing\/[a-z0-9\-]+\/[0-9a-f]{8,}$/i, // /listing/gucci-jacket/63fd... (hex ids)
        /^\/listing\/[a-z0-9\-]+$/i, // /listing/gucci-jacket
        /^\/listings\/[0-9a-f]{8,}$/i, // /listings/63fd...
        /^\/v\/[a-z0-9\-]+\/[0-9a-f]{8,}$/i, // /v/gucci-jacket/63fd...
      ];

      return productPatterns.some((re) => re.test(path));
    } catch (_) {
      return false;
    }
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
        sort_by: 'relevance_v2', // Relevance sorting for best results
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
            '⚠️ Poshmark API: Check your RapidAPI subscription at https://rapidapi.com/marketplace/poshmark-api'
          );
        }

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;

      console.log(`📦 Poshmark API raw response type:`, typeof data);
      console.log(
        `📦 Poshmark API response keys:`,
        Object.keys(data).slice(0, 10)
      );

      // The API returns data directly as an array or in a data/items property
      const poshmarkItems = Array.isArray(data)
        ? data
        : data.data || data.items || [];

      console.log(
        `🔍 Poshmark: Extracted ${poshmarkItems.length} items from response`
      );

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

      // Log first item to see structure
      if (poshmarkItems.length > 0) {
        console.log(
          `📋 First Poshmark item keys:`,
          Object.keys(poshmarkItems[0])
        );
        console.log(
          `📋 First item sample:`,
          JSON.stringify(poshmarkItems[0]).substring(0, 500)
        );
      }

      // Check if API only returned URLs without product data
      const hasOnlyUrls =
        poshmarkItems.length > 0 &&
        poshmarkItems[0].url &&
        !poshmarkItems[0].title &&
        !poshmarkItems[0].price &&
        !poshmarkItems[0].image;

      if (hasOnlyUrls) {
        console.log(
          `🐝 Poshmark API returned only URLs, using ScrapingBee to get product details...`
        );

        // Extract URLs and scrape them with ScrapingBee
        const urlsToScrape = poshmarkItems.slice(0, limit).map((item: any) => ({
          url: item.url,
          priceCategory: undefined,
          title: undefined,
          brand: undefined,
        }));

        const scrapedResponse = await this.scrapingbee.scrapeMultipleUrls(
          urlsToScrape,
          3 // Max 3 concurrent scrapes for Poshmark
        );

        if (!scrapedResponse.success || !scrapedResponse.data) {
          console.warn(
            `⚠️ ScrapingBee failed for Poshmark URLs:`,
            scrapedResponse.error
          );
          return {
            success: false,
            error: scrapedResponse.error || 'Failed to scrape Poshmark URLs',
            source: this.source,
          };
        }

        const scrapedProducts = scrapedResponse.data;
        console.log(
          `✅ Poshmark: Scraped ${scrapedProducts.length} products via ScrapingBee`
        );

        // Convert scraped data to our format
        const formattedProducts = scrapedProducts.map((product: any) => ({
          name: product.title,
          description: product.description || '',
          category: this.categorizeProduct(query),
          price: product.price,
          brand: product.brand || this.extractBrand(product.title),
          link: product.link,
          image: product.image,
          rating: product.rating || 0,
          reviews: product.reviewCount || 0,
          source: 'poshmark',
          rawData: {
            seller: 'Poshmark Seller',
            size: '',
            condition: 'Pre-owned',
            department: '',
            linkSource: 'poshmark_scraped',
            isDirectRetailerLink: true,
            retailerName: 'Poshmark',
          },
        }));

        console.log(
          `✅ Poshmark: Sending ${formattedProducts.length} products to frontend`
        );

        return {
          success: true,
          data: formattedProducts,
          source: this.source,
        };
      }

      // Original flow - if API returns full product data
      console.log(`📦 Poshmark API returned full product data, processing...`);

      // Convert Poshmark API results to our product format
      const products = poshmarkItems
        .slice(0, limit)
        .map((item: any, index: number) => {
          // Extract price - API returns price as number or string
          let price = 0;
          if (item.price) {
            price =
              typeof item.price === 'number'
                ? item.price
                : this.parsePrice(item.price);
          } else if (item.price_amount) {
            // If price is in cents
            price =
              typeof item.price_amount === 'number'
                ? item.price_amount / 100
                : parseFloat(item.price_amount.val || 0) / 100;
          }

          // Extract image - check multiple possible fields
          const imageUrl =
            item.image ||
            item.picture ||
            item.pictures?.[0] ||
            item.pic_url ||
            item.cover_shot?.url ||
            '';

          // Extract seller/creator information
          const seller =
            item.creator || item.seller || item.username || 'Poshmark Seller';

          // Extract size and brand
          const size = item.size || item.size_obj?.display || '';
          const brand =
            item.brand || this.extractBrand(item.title || item.name || '');

          // Extract condition
          const condition = item.condition || 'Pre-owned';

          // Extract title
          const title = item.title || item.name || `Poshmark Item ${index + 1}`;

          // Build product link
          const productLink =
            item.link ||
            item.url ||
            item.share_url ||
            (item.id ? `https://poshmark.com/listing/${item.id}` : '');

          const product = {
            name: title,
            description: `${condition}${size ? ` - Size: ${size}` : ''} - Seller: ${seller}`,
            category: this.categorizeProduct(query),
            price: price,
            brand: brand,
            link: productLink,
            image: imageUrl,
            rating: 0, // Poshmark doesn't provide ratings in this API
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

          // Debug first few products
          if (index < 2) {
            console.log(
              `🔍 Product ${index + 1}: Has image: ${!!imageUrl}, Has link: ${!!productLink}, Link: ${productLink.substring(0, 50)}`
            );
          }

          return product;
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
