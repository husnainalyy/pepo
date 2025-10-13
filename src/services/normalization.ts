import { Product } from '@/types/product';

export class ProductNormalizationService {
  /**
   * Normalizes product data from different APIs into a consistent format
   */
  static normalizeProduct(rawProduct: any, source: string): Product {
    const normalized: Product = {
      name: this.cleanText(rawProduct.name || rawProduct.title || ''),
      link: rawProduct.link || rawProduct.url || '',
      source: source,
    };

    // Price normalization
    if (rawProduct.price !== undefined) {
      normalized.price = this.normalizePrice(rawProduct.price);
    }

    // Image normalization
    if (rawProduct.image || rawProduct.image_url || rawProduct.thumbnail) {
      normalized.image =
        rawProduct.image || rawProduct.image_url || rawProduct.thumbnail;
    }

    // Rating normalization (ensure it's between 0-5)
    if (rawProduct.rating !== undefined) {
      normalized.rating = this.normalizeRating(rawProduct.rating);
    }

    // Reviews count normalization
    if (
      rawProduct.reviews !== undefined ||
      rawProduct.reviews_total !== undefined ||
      rawProduct.num_favorers !== undefined
    ) {
      normalized.reviews =
        rawProduct.reviews ||
        rawProduct.reviews_total ||
        rawProduct.num_favorers;
    }

    // Description normalization
    if (rawProduct.description) {
      normalized.description = this.cleanText(rawProduct.description);
    } else if (rawProduct.snippet) {
      normalized.description = this.cleanText(rawProduct.snippet);
    }

    // Brand normalization
    if (rawProduct.brand) {
      normalized.brand = this.cleanText(rawProduct.brand);
    }

    // Category normalization
    if (rawProduct.category) {
      normalized.category = this.cleanText(rawProduct.category);
    }

    // Availability normalization
    if (rawProduct.availability) {
      normalized.availability = this.normalizeAvailability(
        rawProduct.availability
      );
    }

    // Additional fields for specific sources
    if (source === 'amazon' && rawProduct.asin) {
      normalized.link = `https://amazon.com/dp/${rawProduct.asin}`;
    }

    if (source === 'etsy' && rawProduct.shop) {
      normalized.brand = rawProduct.shop;
    }

    if (source === 'poshmark' && rawProduct.condition) {
      normalized.description = `${normalized.description} (${rawProduct.condition})`;
    }

    return normalized;
  }

  /**
   * Normalizes an array of products from different APIs
   */
  static normalizeProducts(rawProducts: any[], source: string): Product[] {
    return rawProducts
      .map((product) => this.normalizeProduct(product, source))
      .filter((product) => product.name && product.link); // Filter out invalid products
  }

  /**
   * Deduplicates products based on name similarity and price proximity
   */
  static deduplicateProducts(products: Product[]): Product[] {
    const seen = new Set<string>();
    const deduplicated: Product[] = [];

    for (const product of products) {
      const key = this.generateProductKey(product);

      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(product);
      }
    }

    return deduplicated;
  }

  /**
   * Sorts products by relevance score
   */
  static sortProductsByRelevance(
    products: Product[],
    query: string
  ): Product[] {
    return products.sort((a, b) => {
      const scoreA = this.calculateRelevanceScore(a, query);
      const scoreB = this.calculateRelevanceScore(b, query);
      return scoreB - scoreA;
    });
  }

  /**
   * Filters products by price range
   */
  static filterByPriceRange(
    products: Product[],
    minPrice?: number,
    maxPrice?: number
  ): Product[] {
    return products.filter((product) => {
      if (product.price === undefined) return true;

      if (minPrice !== undefined && product.price < minPrice) return false;
      if (maxPrice !== undefined && product.price > maxPrice) return false;

      return true;
    });
  }

  /**
   * Calculates a relevance score for a product based on the search query
   */
  private static calculateRelevanceScore(
    product: Product,
    query: string
  ): number {
    const queryLower = query.toLowerCase();
    const nameLower = product.name.toLowerCase();
    const descriptionLower = (product.description || '').toLowerCase();

    let score = 0;

    // Exact name match gets highest score
    if (nameLower.includes(queryLower)) {
      score += 100;
    }

    // Partial name match
    const nameWords = queryLower.split(' ');
    const matchedWords = nameWords.filter((word) => nameLower.includes(word));
    score += matchedWords.length * 20;

    // Description match
    if (descriptionLower.includes(queryLower)) {
      score += 30;
    }

    // Brand match
    if (product.brand && product.brand.toLowerCase().includes(queryLower)) {
      score += 25;
    }

    // Rating bonus
    if (product.rating && product.rating >= 4) {
      score += 10;
    }

    // Reviews bonus
    if (product.reviews && product.reviews >= 100) {
      score += 5;
    }

    return score;
  }

  /**
   * Generates a unique key for product deduplication
   */
  private static generateProductKey(product: Product): string {
    const name = this.cleanText(product.name).toLowerCase();
    const price = product.price ? Math.round(product.price) : 0;
    const source = product.source;

    return `${source}-${name}-${price}`;
  }

  /**
   * Cleans and normalizes text content
   */
  private static cleanText(text: string): string {
    if (!text) return '';

    return text
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s\-.,!?]/g, '');
  }

  /**
   * Normalizes price values
   */
  private static normalizePrice(price: any): number | undefined {
    if (typeof price === 'number') {
      return price > 0 ? price : undefined;
    }

    if (typeof price === 'string') {
      const match = price.match(/[\d,]+\.?\d*/);
      if (match) {
        const value = parseFloat(match[0].replace(/,/g, ''));
        return value > 0 ? value : undefined;
      }
    }

    return undefined;
  }

  /**
   * Normalizes rating values to 0-5 scale
   */
  private static normalizeRating(rating: any): number | undefined {
    if (typeof rating === 'number') {
      if (rating > 5) {
        return rating / 2; // Convert 10-point scale to 5-point
      }
      return rating >= 0 && rating <= 5 ? rating : undefined;
    }

    if (typeof rating === 'string') {
      const value = parseFloat(rating);
      return this.normalizeRating(value);
    }

    return undefined;
  }

  /**
   * Normalizes availability status
   */
  private static normalizeAvailability(availability: string): string {
    const status = availability.toLowerCase();

    if (status.includes('in stock') || status.includes('available')) {
      return 'in_stock';
    }
    if (status.includes('out of stock') || status.includes('unavailable')) {
      return 'out_of_stock';
    }
    if (status.includes('limited') || status.includes('few left')) {
      return 'limited';
    }
    if (status.includes('pre-order') || status.includes('preorder')) {
      return 'pre_order';
    }
    if (status.includes('discontinued')) {
      return 'discontinued';
    }

    return 'in_stock'; // Default to in stock
  }
}
