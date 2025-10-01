import { BaseApiIntegration } from './base';
import { AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/product';

interface PerplexityProductUrl {
  url: string;
  title: string;
  brand: string;
  priceCategory: 'luxury' | 'normal' | 'cheap';
  estimatedPrice?: number;
}

interface PerplexityResponse {
  luxury: PerplexityProductUrl[];
  normal: PerplexityProductUrl[];
  cheap: PerplexityProductUrl[];
}

export class PerplexityIntegration extends BaseApiIntegration {
  constructor() {
    const apiKey = process.env.PERPLEXITY_API_KEY || '';
    if (!apiKey) {
      console.warn('⚠️ PERPLEXITY_API_KEY not found in environment variables');
    }

    super(
      'https://api.perplexity.ai',
      apiKey,
      'perplexity',
      60000 // 60 second timeout for Perplexity
    );
  }

  protected addAuthentication(config: AxiosRequestConfig): void {
    if (!config.headers) {
      config.headers = {};
    }
    config.headers['Authorization'] = `Bearer ${this.apiKey}`;
  }

  /**
   * Get categorized product URLs for a fashion query
   * Returns 30 URLs: 10 luxury, 10 normal, 10 cheap
   */
  async getCategorizedProductUrls(
    query: string
  ): Promise<ApiResponse<PerplexityResponse>> {
    try {
      if (!this.apiKey || this.apiKey.trim() === '') {
        console.warn(
          '⚠️ Perplexity API: API key not configured - skipping Perplexity search'
        );
        console.warn(
          '⚠️ Add PERPLEXITY_API_KEY to .env.local to enable Perplexity'
        );
        return {
          success: false,
          error:
            'Perplexity API key not configured. Add PERPLEXITY_API_KEY to .env.local',
          source: this.source,
        };
      }

      console.log(`\n🔮 PERPLEXITY: Fetching product URLs...`);

      // Use Perplexity Search API to get product URLs
      const allResults: PerplexityProductUrl[] = [];

      // Search for luxury brands
      const luxuryQuery = `${query} luxury designer brands Gucci Prada Louis Vuitton`;
      const luxuryResults = await this.searchPerplexity(luxuryQuery, 10);
      allResults.push(
        ...luxuryResults.map((r) => ({
          ...r,
          priceCategory: 'luxury' as const,
        }))
      );

      // Search for normal brands
      const normalQuery = `${query} Zara H&M Mango mid-range brands`;
      const normalResults = await this.searchPerplexity(normalQuery, 10);
      allResults.push(
        ...normalResults.map((r) => ({
          ...r,
          priceCategory: 'normal' as const,
        }))
      );

      // Search for cheap brands
      const cheapQuery = `${query} affordable budget Forever 21 SHEIN`;
      const cheapResults = await this.searchPerplexity(cheapQuery, 10);
      allResults.push(
        ...cheapResults.map((r) => ({ ...r, priceCategory: 'cheap' as const }))
      );

      console.log(
        `   → Found ${allResults.length} URLs: ${luxuryResults.length} luxury, ${normalResults.length} mid-range, ${cheapResults.length} budget`
      );

      const categorizedResults: PerplexityResponse = {
        luxury: allResults.filter((r) => r.priceCategory === 'luxury'),
        normal: allResults.filter((r) => r.priceCategory === 'normal'),
        cheap: allResults.filter((r) => r.priceCategory === 'cheap'),
      };

      return {
        success: true,
        data: categorizedResults,
        source: this.source,
      };
    } catch (error: any) {
      console.error('❌ Perplexity API error:', error);
      return {
        success: false,
        error: error.message || 'Perplexity API request failed',
        source: this.source,
      };
    }
  }

  /**
   * Search Perplexity API for product URLs
   */
  private async searchPerplexity(
    query: string,
    maxResults: number = 10
  ): Promise<PerplexityProductUrl[]> {
    try {
      // Add shopping-specific keywords to get product pages, not blog posts
      const shoppingQuery = `${query} buy shop price for sale`;

      const response = await this.makeRequest<any>('/search', {
        method: 'POST',
        data: {
          query: shoppingQuery,
          max_results: maxResults * 2, // Get more results for filtering
          max_tokens_per_page: 1024,
        },
      });

      if (!response.success || !response.data) {
        return [];
      }

      const results = response.data.results || [];

      if (!Array.isArray(results)) {
        return [];
      }

      // Filter to only include shopping/product URLs (not blogs/articles/YouTube)
      const productUrls: PerplexityProductUrl[] = results
        .filter((result: any) => this.isProductUrl(result.url))
        .filter((result: any) => result.url && result.title)
        .slice(0, maxResults) // Take only the requested amount after filtering
        .map((result: any) => ({
          url: result.url,
          title: result.title || 'Unknown Product',
          brand: this.extractBrand(result.title || result.snippet || ''),
          priceCategory: 'normal' as const, // Will be overridden by caller
          estimatedPrice: this.estimatePrice(result.snippet || ''),
        }));

      return productUrls;
    } catch (error: any) {
      console.error(`❌ Perplexity error:`, error.message);
      return [];
    }
  }

  /**
   * Check if URL is a product page (not blog/article/video)
   */
  private isProductUrl(url: string): boolean {
    const urlLower = url.toLowerCase();

    // ❌ Exclude non-shopping sites
    const excludePatterns = [
      'youtube.com',
      'youtu.be', // Videos
      'blog',
      'article',
      'guide',
      'news', // Blog/article keywords
      'wikipedia.org',
      'wiki', // Wikis
      'reddit.com',
      'quora.com', // Forums
      'pinterest.com',
      'instagram.com', // Social media
      'tiktok.com',
      'facebook.com',
      '/blogs/',
      '/blog/',
      '/news/', // Blog paths
      '/articles/',
      '/guide/', // Article paths
      'cosmopolitan.com',
      'vogue.com', // Magazine sites
      'whowhatwear.com',
    ];

    for (const pattern of excludePatterns) {
      if (urlLower.includes(pattern)) {
        return false;
      }
    }

    // ✅ Prefer known shopping sites
    const shoppingSites = [
      'gucci.com',
      'prada.com',
      'louisvuitton.com',
      'chanel.com',
      'dior.com',
      'farfetch.com',
      'nordstrom.com',
      'saksfifthavenue.com',
      'bloomingdales.com',
      'zara.com',
      'hm.com',
      'mango.com',
      'gap.com',
      'uniqlo.com',
      'forever21.com',
      'shein.com',
      'oldnavy.com',
      'asos.com',
      'amazon.com',
      'ebay.com',
      'etsy.com',
      'schottnyc.com',
      'thejacketmaker.com',
      'wilsonsleather.com',
      'allsaints.com',
      'thursdayboots.com',
      'buffalojackson.com',
    ];

    for (const site of shoppingSites) {
      if (urlLower.includes(site)) {
        return true;
      }
    }

    // ✅ Include URLs with product indicators
    const productIndicators = [
      '/product/',
      '/item/',
      '/p/',
      '-p-',
      '/shop/',
      '/buy/',
    ];
    for (const indicator of productIndicators) {
      if (urlLower.includes(indicator)) {
        return true;
      }
    }

    // Default: exclude if not explicitly recognized as shopping
    return false;
  }

  /**
   * Extract brand name from text
   */
  private extractBrand(text: string): string {
    const commonBrands = [
      'Gucci',
      'Prada',
      'Louis Vuitton',
      'Chanel',
      'Dior',
      'Versace',
      'Zara',
      'H&M',
      'Mango',
      'Gap',
      'Uniqlo',
      'Forever 21',
      'SHEIN',
      'Old Navy',
      'Primark',
    ];

    for (const brand of commonBrands) {
      if (text.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }

    return 'Unknown';
  }

  /**
   * Estimate price from snippet text
   */
  private estimatePrice(text: string): number | undefined {
    const priceMatch = text.match(/\$(\d+(?:,\d{3})*(?:\.\d{2})?)/);
    if (priceMatch) {
      return parseFloat(priceMatch[1].replace(/,/g, ''));
    }
    return undefined;
  }
}
