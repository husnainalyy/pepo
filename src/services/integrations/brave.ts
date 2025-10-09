import { BaseApiIntegration } from './base';
import { ApiResponse, Product } from '@/types/product';

interface BraveSearchResult {
  title: string;
  url: string;
  description: string;
  extra_snippets?: string[];
  thumbnail?: {
    src: string;
    width: number;
    height: number;
  };
  age?: string;
  language?: string;
  location?: string;
  type?: string;
}

interface BraveSearchResponse {
  type: string;
  results: BraveSearchResult[];
  web?: {
    results: BraveSearchResult[];
  };
  news?: {
    results: BraveSearchResult[];
  };
  images?: {
    results: BraveSearchResult[];
  };
  videos?: {
    results: BraveSearchResult[];
  };
  shopping?: {
    results: BraveSearchResult[];
  };
}

export class BraveSearchIntegration extends BaseApiIntegration {
  private fashionBrands = {
    luxury: [
      'Gucci',
      'Prada',
      'Louis Vuitton',
      'Chanel',
      'Dior',
      'Versace',
      'Burberry',
      'Saint Laurent',
      'Givenchy',
      'Balenciaga',
    ],
    normal: [
      'Zara',
      'H&M',
      'Mango',
      'Gap',
      'Banana Republic',
      'J.Crew',
      'Uniqlo',
      'COS',
      'Massimo Dutti',
      'Express',
    ],
    cheap: [
      'Forever 21',
      'Old Navy',
      'Primark',
      'SHEIN',
      'Fashion Nova',
      'Boohoo',
      'Missguided',
      'PrettyLittleThing',
      'Charlotte Russe',
      'Wet Seal',
    ],
  };

  constructor() {
    const apiKey = process.env.BRAVE_API_KEY;
    if (!apiKey) {
      throw new Error('BRAVE_API_KEY environment variable is required');
    }

    super('https://api.search.brave.com/res/v1', apiKey, 'Brave Search', 15000);
  }

  protected addAuthentication(config: any): void {
    config.headers = {
      ...config.headers,
      'X-Subscription-Token': this.apiKey,
    };
  }

  async searchProducts(
    query: string,
    count = 20
  ): Promise<ApiResponse<Product[]>> {
    try {
      const products: Product[] = [];
      const productsPerType = Math.max(5, Math.floor(count / 4)); // At least 5 per type

      // Search for different product types
      const searchTypes = [
        { type: 'clothing', query: `${query} clothing apparel` },
        { type: 'shoes', query: `${query} shoes footwear` },
        { type: 'accessories', query: `${query} accessories bags jewelry` },
        { type: 'beauty', query: `${query} beauty cosmetics skincare` },
      ];

      for (const searchType of searchTypes) {
        try {
          const searchResults = await this.performSearch(
            searchType.query,
            productsPerType
          );
          const typedProducts = this.transformToProducts(
            searchResults,
            searchType.type
          );
          products.push(...typedProducts);
        } catch (error) {
          console.warn(`Failed to search for ${searchType.type}:`, error);
          // Continue with other types even if one fails
        }
      }

      // If we don't have enough products, do a general search
      if (products.length < count) {
        const generalResults = await this.performSearch(
          query,
          count - products.length
        );
        const generalProducts = this.transformToProducts(
          generalResults,
          'general'
        );
        products.push(...generalProducts);
      }

      // Limit to requested count and remove duplicates
      const uniqueProducts = this.removeDuplicates(products).slice(0, count);

      return {
        success: true,
        data: uniqueProducts,
        source: this.source,
      };
    } catch (error) {
      return this.handleError(error, 'searchProducts');
    }
  }

  private async performSearch(
    query: string,
    count: number
  ): Promise<BraveSearchResult[]> {
    const params = {
      q: query,
      count: Math.min(count, 20), // Brave API max is 20 per request
      offset: 0,
      mkt: 'en-US',
      safesearch: 'moderate',
      text_decorations: false,
      text_format: 'Raw',
    };

    const response = await this.makeRequest<BraveSearchResponse>(
      '/web/search',
      {
        method: 'GET',
        params,
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to fetch search results');
    }

    // Extract results from different sections
    const allResults: BraveSearchResult[] = [];

    if (response.data.web?.results) {
      allResults.push(...response.data.web.results);
    }
    if (response.data.shopping?.results) {
      allResults.push(...response.data.shopping.results);
    }
    if (response.data.images?.results) {
      allResults.push(...response.data.images.results);
    }

    return allResults.slice(0, count);
  }

  private transformToProducts(
    results: BraveSearchResult[],
    category: string
  ): Product[] {
    return results
      .filter((result) => this.isValidProduct(result))
      .map((result, index) => {
        const price = this.extractPrice(result.description || result.title);
        const brand = this.extractBrand(result.title, result.description);
        const imageUrl =
          result.thumbnail?.src ||
          this.extractImageFromDescription(result.description);

        return {
          id: `brave_${Date.now()}_${index}`,
          title: this.cleanTitle(result.title),
          description: result.description || '',
          price: price,
          originalPrice: price,
          currency: 'USD',
          brand: brand,
          category: category,
          subcategory: this.categorizeProduct(result.title, result.description),
          imageUrl: imageUrl,
          productUrl: result.url,
          source: 'brave',
          availability: 'in_stock',
          rating: 0,
          reviewCount: 0,
          discount: 0,
          tags: this.extractTags(result.title, result.description),
          specifications: {},
          variants: [],
          shipping: {
            free: false,
            estimatedDays: '3-7',
            cost: 0,
          },
          seller: {
            name: this.extractSeller(result.url),
            rating: 0,
            reviewCount: 0,
          },
          metadata: {
            searchQuery: result.title,
            sourceType: 'brave_search',
            lastUpdated: new Date().toISOString(),
          },
        };
      });
  }

  private isValidProduct(result: BraveSearchResult): boolean {
    if (!result.title || !result.url) return false;

    // Filter out non-product results
    const title = result.title.toLowerCase();
    const description = (result.description || '').toLowerCase();

    // Skip if it's clearly not a product
    const nonProductKeywords = [
      'wikipedia',
      'youtube',
      'facebook',
      'instagram',
      'twitter',
      'linkedin',
      'pinterest',
      'reddit',
      'forum',
      'blog',
      'article',
      'news',
      'review',
      'guide',
      'how to',
      'tutorial',
    ];

    return !nonProductKeywords.some(
      (keyword) => title.includes(keyword) || description.includes(keyword)
    );
  }

  private cleanTitle(title: string): string {
    return title
      .replace(/\s*-\s*.*$/, '') // Remove everything after dash
      .replace(/\s*\|.*$/, '') // Remove everything after pipe
      .replace(/\s*::.*$/, '') // Remove everything after double colon
      .trim();
  }

  private extractPrice(text: string): number {
    if (!text) return 0;

    // Look for price patterns
    const priceRegex = /\$(\d+(?:\.\d{2})?)/g;
    const matches = text.match(priceRegex);

    if (matches && matches.length > 0) {
      const prices = matches.map((match) => parseFloat(match.replace('$', '')));
      return Math.max(...prices); // Return highest price found
    }

    return 0;
  }

  private extractBrand(title: string, description: string): string {
    const text = `${title} ${description}`.toLowerCase();

    // Check all brand tiers
    const allBrands = [
      ...this.fashionBrands.luxury,
      ...this.fashionBrands.normal,
      ...this.fashionBrands.cheap,
    ];

    for (const brand of allBrands) {
      if (text.includes(brand.toLowerCase())) {
        return brand;
      }
    }

    return 'Unknown';
  }

  private categorizeProduct(title: string, description: string): string {
    const text = `${title} ${description}`.toLowerCase();

    if (
      text.includes('shirt') ||
      text.includes('blouse') ||
      text.includes('top')
    ) {
      return 'tops';
    } else if (
      text.includes('pants') ||
      text.includes('jeans') ||
      text.includes('trousers')
    ) {
      return 'bottoms';
    } else if (text.includes('dress') || text.includes('gown')) {
      return 'dresses';
    } else if (
      text.includes('shoes') ||
      text.includes('sneakers') ||
      text.includes('boots')
    ) {
      return 'footwear';
    } else if (
      text.includes('bag') ||
      text.includes('purse') ||
      text.includes('handbag')
    ) {
      return 'bags';
    } else if (
      text.includes('jewelry') ||
      text.includes('necklace') ||
      text.includes('ring')
    ) {
      return 'jewelry';
    } else if (
      text.includes('makeup') ||
      text.includes('cosmetic') ||
      text.includes('skincare')
    ) {
      return 'beauty';
    }

    return 'accessories';
  }

  private extractImageFromDescription(description: string): string {
    // Look for image URLs in description
    const imageRegex = /https?:\/\/[^\s]+\.(jpg|jpeg|png|gif|webp)/i;
    const match = description.match(imageRegex);
    return match ? match[0] : '';
  }

  private extractTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = [];

    const tagKeywords = [
      'vintage',
      'new',
      'sale',
      'discount',
      'limited',
      'exclusive',
      'premium',
      'luxury',
      'affordable',
      'trendy',
      'classic',
      'casual',
      'formal',
      'party',
      'work',
      'everyday',
      'summer',
      'winter',
      'spring',
      'fall',
      'seasonal',
    ];

    tagKeywords.forEach((keyword) => {
      if (text.includes(keyword)) {
        tags.push(keyword);
      }
    });

    return tags;
  }

  private extractSeller(url: string): string {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return 'Unknown';
    }
  }

  private removeDuplicates(products: Product[]): Product[] {
    const seen = new Set<string>();
    return products.filter((product) => {
      const key = `${product.title}_${product.brand}_${product.price}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Method to search with brand targeting
  async searchWithBrandTargeting(
    query: string,
    count = 20
  ): Promise<ApiResponse<Product[]>> {
    try {
      const products: Product[] = [];
      const productsPerTier = Math.max(5, Math.floor(count / 3));

      // Search each brand tier
      const tiers = ['luxury', 'normal', 'cheap'] as const;

      for (const tier of tiers) {
        const brands = this.fashionBrands[tier];
        const randomBrand = brands[Math.floor(Math.random() * brands.length)];
        const brandQuery = `${query} ${randomBrand}`;

        try {
          const searchResults = await this.performSearch(
            brandQuery,
            productsPerTier
          );
          const typedProducts = this.transformToProducts(searchResults, tier);
          products.push(...typedProducts);
        } catch (error) {
          console.warn(`Failed to search ${tier} brands:`, error);
        }
      }

      // Fill remaining slots with general search
      if (products.length < count) {
        const generalResults = await this.performSearch(
          query,
          count - products.length
        );
        const generalProducts = this.transformToProducts(
          generalResults,
          'general'
        );
        products.push(...generalProducts);
      }

      const uniqueProducts = this.removeDuplicates(products).slice(0, count);

      return {
        success: true,
        data: uniqueProducts,
        source: this.source,
      };
    } catch (error) {
      return this.handleError(error, 'searchWithBrandTargeting');
    }
  }
}
