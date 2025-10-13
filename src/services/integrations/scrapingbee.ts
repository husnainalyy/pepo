import { BaseApiIntegration } from './base';
import { AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/product';

interface ScrapedProduct {
  title: string;
  price: number;
  currency: string;
  image: string;
  link: string;
  description?: string;
  brand?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  priceCategory?: 'luxury' | 'normal' | 'cheap';
}

export class ScrapingBeeIntegration extends BaseApiIntegration {
  constructor() {
    const apiKey = process.env.SCRAPINGBEE_API_KEY || '';
    if (!apiKey) {
      console.warn('⚠️ SCRAPINGBEE_API_KEY not found in environment variables');
    }

    super(
      'https://app.scrapingbee.com/api/v1',
      apiKey,
      'scrapingbee',
      30000 // 30 second timeout
    );
  }

  protected addAuthentication(config: AxiosRequestConfig): void {
    // ScrapingBee uses API key as query parameter
    if (!config.params) {
      config.params = {};
    }
    // Ensure API key is set first, before other params
    config.params = {
      api_key: this.apiKey,
      ...config.params,
    };
  }

  /**
   * Scrape a single product URL
   */
  async scrapeProductUrl(
    url: string,
    priceCategory?: 'luxury' | 'normal' | 'cheap',
    title?: string,
    brand?: string
  ): Promise<ApiResponse<ScrapedProduct>> {
    try {
      if (!this.apiKey) {
        return {
          success: false,
          error: 'ScrapingBee API key not configured',
          source: this.source,
        };
      }

      // Detect if this is a Poshmark URL
      const isPoshmark = url.includes('poshmark.com');

      // Use ScrapingBee's extract rules for product data
      const extractRules = isPoshmark
        ? {
            // Poshmark-specific selectors
            title: {
              selector: 'h1[data-vv-name="title"], meta[property="og:title"]',
              type: 'text',
              output: '@content || text',
            },
            price: {
              selector:
                '.listing-price__current, [data-test="listing-price"], meta[property="product:price:amount"]',
              type: 'text',
              output: '@content || text',
            },
            image: {
              selector:
                'img[data-test="listing-image"], .listing__image img, meta[property="og:image"]',
              type: 'attribute',
              output: '@src || @content',
            },
            description: {
              selector:
                '[data-test="listing-description"], .listing__description, meta[property="og:description"]',
              type: 'text',
              output: '@content || text',
            },
            brand: {
              selector:
                '[data-test="listing-brand"], .listing__brand, meta[property="product:brand"]',
              type: 'text',
              output: '@content || text',
            },
            size: {
              selector: '[data-test="listing-size"], .listing__size',
              type: 'text',
            },
            condition: {
              selector: '[data-test="listing-condition"], .listing__condition',
              type: 'text',
            },
          }
        : {
            // Generic product selectors
            title: {
              selector:
                'h1, .product-title, [data-test="product-title"], .ProductTitle, meta[property="og:title"]',
              type: 'text',
              output: '@content || text',
            },
            price: {
              selector:
                '.price, [data-test="product-price"], .ProductPrice, meta[property="product:price:amount"]',
              type: 'text',
              output: '@content || text',
            },
            image: {
              selector:
                'img[data-test="product-image"], .product-image img, meta[property="og:image"]',
              type: 'attribute',
              output: '@src || @content',
            },
            description: {
              selector:
                '.product-description, [data-test="product-description"], meta[property="og:description"]',
              type: 'text',
              output: '@content || text',
            },
            brand: {
              selector:
                '.brand, [data-test="brand"], meta[property="product:brand"]',
              type: 'text',
              output: '@content || text',
            },
            rating: {
              selector:
                '.rating, [data-test="rating"], [itemprop="ratingValue"]',
              type: 'text',
            },
            reviewCount: {
              selector:
                '.review-count, [data-test="review-count"], [itemprop="reviewCount"]',
              type: 'text',
            },
            availability: {
              selector:
                '.availability, [data-test="availability"], [itemprop="availability"]',
              type: 'text',
              output: '@content || text',
            },
          };

      // ScrapingBee API call - Get raw HTML for better reliability
      const response = await this.makeRequest<string>('/', {
        method: 'GET',
        params: {
          url: url,
          // Simplify - just get the HTML without extract_rules
        },
      });

      if (!response.success || !response.data) {
        console.warn(`⚠️ ScrapingBee: Failed to scrape ${url}`, response.error);
        return {
          success: false,
          error: response.error || 'Failed to scrape URL',
          source: this.source,
        };
      }

      // Parse the HTML response
      const html = response.data as any;

      // Extract data from meta tags and fallbacks
      const extractedTitle =
        this.extractMetaTag(html, 'og:title') ||
        this.extractMetaTag(html, 'twitter:title') ||
        this.extractMetaTag(html, 'title') ||
        this.extractFromTag(html, 'title') ||
        title ||
        'Unknown Product';

      const extractedPrice =
        this.extractPrice(this.extractMetaTag(html, 'product:price:amount')) ||
        this.extractPrice(this.extractMetaTag(html, 'og:price:amount')) ||
        this.extractPrice(this.extractMetaTag(html, 'price')) ||
        this.extractPriceFromHTML(html);

      const extractedImage =
        this.extractMetaTag(html, 'og:image') ||
        this.extractMetaTag(html, 'og:image:url') ||
        this.extractMetaTag(html, 'twitter:image') ||
        this.extractMetaTag(html, 'twitter:image:src') ||
        this.extractImageFromHTML(html);

      const extractedDescription =
        this.extractMetaTag(html, 'og:description') ||
        this.extractMetaTag(html, 'twitter:description') ||
        this.extractMetaTag(html, 'description') ||
        '';

      const extractedBrand =
        this.extractMetaTag(html, 'product:brand') ||
        this.extractMetaTag(html, 'og:brand') ||
        this.extractMetaTag(html, 'brand') ||
        brand ||
        '';

      const product: ScrapedProduct = {
        title: extractedTitle,
        price: extractedPrice,
        currency: 'USD',
        image: extractedImage,
        link: url,
        description: extractedDescription,
        brand: extractedBrand,
        rating: undefined,
        reviewCount: undefined,
        availability: 'Available',
        priceCategory: priceCategory,
      };

      return {
        success: true,
        data: product,
        source: this.source,
      };
    } catch (error: any) {
      console.error(`❌ ScrapingBee error for ${url}:`, error.message);
      return {
        success: false,
        error: error.message || 'ScrapingBee request failed',
        source: this.source,
      };
    }
  }

  /**
   * Scrape multiple product URLs in parallel
   */
  async scrapeMultipleUrls(
    urls: Array<{
      url: string;
      priceCategory?: 'luxury' | 'normal' | 'cheap';
      title?: string;
      brand?: string;
    }>,
    maxConcurrent = 5
  ): Promise<ApiResponse<ScrapedProduct[]>> {
    try {
      const products: ScrapedProduct[] = [];
      const errors: string[] = [];

      // Process URLs in batches to avoid overwhelming the API
      for (let i = 0; i < urls.length; i += maxConcurrent) {
        const batch = urls.slice(i, i + maxConcurrent);
        const promises = batch.map((item) =>
          this.scrapeProductUrl(
            item.url,
            item.priceCategory,
            item.title,
            item.brand
          )
        );

        const results = await Promise.allSettled(promises);

        results.forEach((result, index) => {
          if (result.status === 'fulfilled' && result.value.success) {
            products.push(result.value.data!);
          } else if (result.status === 'fulfilled') {
            errors.push(
              `Failed to scrape ${batch[index].url}: ${result.value.error}`
            );
          } else {
            errors.push(
              `Failed to scrape ${batch[index].url}: ${result.reason}`
            );
          }
        });

        // Small delay between batches
        if (i + maxConcurrent < urls.length) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (products.length === 0) {
        return {
          success: false,
          error: `Failed to scrape any products. Errors: ${errors.join('; ')}`,
          source: this.source,
        };
      }

      return {
        success: true,
        data: products,
        source: this.source,
      };
    } catch (error: any) {
      console.error('❌ ScrapingBee batch error:', error);
      return {
        success: false,
        error: error.message || 'ScrapingBee batch request failed',
        source: this.source,
      };
    }
  }

  /**
   * Extract meta tag content from HTML
   */
  private extractMetaTag(html: string, property: string): string {
    try {
      // Match meta tags with property or name attribute
      const regex = new RegExp(
        `<meta[^>]*(?:property|name)=["']${property}["'][^>]*content=["']([^"']*)["']`,
        'i'
      );
      const match = html.match(regex);
      if (match && match[1]) {
        return match[1].trim();
      }

      // Try reverse order (content before property)
      const reverseRegex = new RegExp(
        `<meta[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${property}["']`,
        'i'
      );
      const reverseMatch = html.match(reverseRegex);
      if (reverseMatch && reverseMatch[1]) {
        return reverseMatch[1].trim();
      }

      return '';
    } catch (error) {
      return '';
    }
  }

  /**
   * Extract and parse price from string
   */
  private extractPrice(priceStr: string | undefined): number {
    if (!priceStr) return 0;

    try {
      // Remove currency symbols and commas
      const cleaned = priceStr.replace(/[$€£,]/g, '').trim();
      const match = cleaned.match(/(\d+\.?\d*)/);
      if (match) {
        return parseFloat(match[1]);
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Extract content from HTML tags (not meta tags)
   */
  private extractFromTag(html: string, tagName: string): string {
    try {
      const regex = new RegExp(`<${tagName}[^>]*>([^<]*)<\/${tagName}>`, 'i');
      const match = html.match(regex);
      return match && match[1] ? match[1].trim() : '';
    } catch (error) {
      return '';
    }
  }

  /**
   * Try to extract price from HTML by looking for price patterns
   */
  private extractPriceFromHTML(html: string): number {
    try {
      // Common price patterns in HTML
      const patterns = [
        /class="[^"]*price[^"]*"[^>]*>\s*[$€£]?\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i,
        /data-price="(\d+(?:\.\d{2})?)"/i,
        /price["\s]*:\s*["']?(\d+(?:\.\d{2})?)/i,
        /"price"\s*:\s*(\d+(?:\.\d{2})?)/i,
      ];

      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1]) {
          const cleaned = match[1].replace(/,/g, '');
          const price = parseFloat(cleaned);
          if (price > 0) {
            return price;
          }
        }
      }

      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Try to extract image URL from HTML
   */
  private extractImageFromHTML(html: string): string {
    try {
      // Common image patterns
      const patterns = [
        /<img[^>]*class="[^"]*product[^"]*"[^>]*src="([^"]*)"/i,
        /<img[^>]*data-src="([^"]*)"/i,
        /<img[^>]*itemprop="image"[^>]*src="([^"]*)"/i,
      ];

      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1]) {
          return match[1].trim();
        }
      }

      return '';
    } catch (error) {
      return '';
    }
  }
}
