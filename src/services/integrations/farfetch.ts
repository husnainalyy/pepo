import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class FarfetchApiIntegration extends BaseApiIntegration {
  private rapidApiHost: string;

  constructor() {
    const apiKey = process.env.RAPIDAPI_KEY || 'no-key-configured';

    // RapidAPI Farfetch endpoint
    super('https://farfetch-data.p.rapidapi.com', apiKey, 'farfetch', 30000);
    this.rapidApiHost = 'farfetch-data.p.rapidapi.com';
  }

  protected addAuthentication(config: any): void {
    // RapidAPI uses specific headers for authentication
    config.headers = {
      ...config.headers,
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.rapidApiHost,
    };
  }

  async searchProducts(query: string, limit = 20): Promise<ApiResponse<any[]>> {
    try {
      if (
        !this.apiKey ||
        this.apiKey === 'your_farfetch_rapidapi_key_here' ||
        this.apiKey === 'no-key-configured'
      ) {
        const errorMsg =
          'Farfetch RapidAPI key not configured or inactive. Skipping Farfetch search.';
        console.warn('⚠️ Farfetch API:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // RapidAPI Farfetch search endpoint with improved parameters
      const searchParams = new URLSearchParams({
        keyword: query,
        page: '1',
        country: 'US',
        currency: 'USD',
        sort: 'relevance', // Sort by relevance for better results
        view: '180', // Request more products to filter from
      });

      const response = await this.makeRequest(
        `/search.php?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `Farfetch API request failed: ${response.error}`;
        console.warn('⚠️ Farfetch API:', errorMsg);

        // If it's a permission/subscription error, provide helpful message
        if (
          response.error?.includes('forbidden') ||
          response.error?.includes('permission')
        ) {
          console.warn(
            '⚠️ Farfetch API: Check your RapidAPI subscription at https://rapidapi.com/datascraper/api/farfetch-data'
          );
        }

        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;

      // Farfetch API returns products in data.products.entries
      const farfetchItems =
        data?.products?.entries || data?.data?.products?.entries || [];

      console.log(
        '🔍 Farfetch: Found',
        Array.isArray(farfetchItems) ? farfetchItems.length : 0,
        'products'
      );

      if (!Array.isArray(farfetchItems)) {
        console.warn('⚠️ Farfetch: Response data is not an array:', {
          dataType: typeof farfetchItems,
          dataKeys: farfetchItems ? Object.keys(farfetchItems) : [],
        });

        const errorMsg = `Unexpected response format from Farfetch API`;
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (farfetchItems.length === 0) {
        const errorMsg = 'No Farfetch items found for this query';
        console.warn('⚠️ Farfetch:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Convert Farfetch API results to our product format
      const products = farfetchItems
        .slice(0, limit * 2) // Get more products to filter for relevance
        .map((item: any, index: number) => {
          // Extract price - Farfetch may have different price structures
          const price =
            item.priceInfo?.formattedFinalPrice ||
            item.price?.price_original ||
            item.price?.price_retail ||
            item.price?.formattedPrice ||
            item.price ||
            0;

          // 🔥 IMPROVED: Extract HIGH-RESOLUTION image
          const imageUrl = this.getHighResImage(item);

          // Extract brand
          const brand =
            item.brand?.name ||
            item.brandName ||
            item.brand_name ||
            item.brand ||
            this.extractBrand(item.name || item.shortDescription || '');

          // Extract colors and sizes if available
          const color = item.color?.name || item.color || '';
          const sizes = item.sizes?.length
            ? `${item.sizes.length} sizes available`
            : '';

          // Build description
          let description = brand !== 'Unknown' ? `By ${brand}` : '';
          if (color) description += `${description ? ' • ' : ''}${color}`;
          if (sizes) description += `${description ? ' • ' : ''}${sizes}`;
          if (item.shortDescription)
            description += `${description ? ' • ' : ''}${item.shortDescription}`;

          // 🔥 IMPROVED: Calculate relevance score
          const relevanceScore = this.calculateRelevance(item, query);

          return {
            name:
              item.name ||
              item.shortDescription ||
              `Farfetch Item ${index + 1}`,
            description: description || 'Luxury fashion item from Farfetch',
            category: this.categorizeProduct(query),
            price: this.parsePrice(price),
            brand: brand,
            link:
              item.url ||
              item.productUrl ||
              item.link ||
              `https://www.farfetch.com`,
            image: imageUrl,
            rating: 0, // Farfetch doesn't provide ratings in API
            reviews: 0,
            source: 'farfetch',
            rawData: {
              brand: brand,
              color: color,
              sizes: sizes,
              retailer: 'Farfetch',
              linkSource: 'farfetch_direct',
              isDirectRetailerLink: true,
              retailerName: 'Farfetch',
              relevanceScore: relevanceScore, // Add relevance score
              originalData: item, // Keep original for debugging
            },
          };
        });

      // 🔥 IMPROVED: Filter by relevance and sort
      const validProducts = products
        .filter((product) => {
          const hasImage = product.image && product.image.trim() !== '';
          const hasLink = product.link && product.link.trim() !== '';
          const hasValidLink = hasLink && product.link.includes('farfetch.com');
          const hasPrice = product.price > 0;
          const isRelevant = (product.rawData.relevanceScore || 0) > 0.3; // Only keep relevant items

          return hasImage && hasValidLink && hasPrice && isRelevant;
        })
        .sort((a, b) => {
          // Sort by relevance score (best matches first)
          const scoreA = a.rawData.relevanceScore || 0;
          const scoreB = b.rawData.relevanceScore || 0;
          return scoreB - scoreA;
        })
        .slice(0, limit); // Take top N after sorting

      console.log(
        `✅ Farfetch: Sending ${validProducts.length} products to frontend`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error: 'No Farfetch items found with valid images, links, and prices',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `Farfetch API error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ Farfetch API:', errorMsg);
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
      'Gucci',
      'Prada',
      'Louis Vuitton',
      'Chanel',
      'Balenciaga',
      'Saint Laurent',
      'Versace',
      'Dolce & Gabbana',
      'Fendi',
      'Givenchy',
      'Valentino',
      'Bottega Veneta',
      'Burberry',
      'Alexander McQueen',
      'Off-White',
      'Dior',
      'Celine',
      'Loewe',
      'Nanushka',
      'Acne Studios',
      'The Row',
      'Loro Piana',
      'Brunello Cucinelli',
      'Rick Owens',
      'Maison Margiela',
      'Jacquemus',
      'Stone Island',
      'Moncler',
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
      lowerQuery.includes('heel') ||
      lowerQuery.includes('sandal')
    ) {
      return 'Shoes';
    } else if (
      lowerQuery.includes('bag') ||
      lowerQuery.includes('purse') ||
      lowerQuery.includes('handbag') ||
      lowerQuery.includes('backpack') ||
      lowerQuery.includes('tote')
    ) {
      return 'Bags';
    } else if (
      lowerQuery.includes('jewelry') ||
      lowerQuery.includes('necklace') ||
      lowerQuery.includes('bracelet') ||
      lowerQuery.includes('earring') ||
      lowerQuery.includes('ring')
    ) {
      return 'Jewelry';
    } else if (
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('blouse') ||
      lowerQuery.includes('top') ||
      lowerQuery.includes('tee') ||
      lowerQuery.includes('sweater')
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
      lowerQuery.includes('belt') ||
      lowerQuery.includes('hat')
    ) {
      return 'Accessories';
    } else {
      return 'Luxury Fashion';
    }
  }

  // 🔥 NEW: Get highest resolution image available
  private getHighResImage(item: any): string {
    // Try different image sources in order of quality
    // Farfetch API may return images in different formats

    // Option 1: Try to get the largest image from images array
    if (Array.isArray(item.images) && item.images.length > 0) {
      // Some APIs have size variants like 'large', 'xlarge', 'original'
      const largeImage =
        item.images[0]?.largeUrl ||
        item.images[0]?.xlUrl ||
        item.images[0]?.large ||
        item.images[0]?.url_large ||
        item.images[0]?.url;

      if (largeImage) {
        // If URL contains size parameters, try to maximize them
        return this.upscaleImageUrl(largeImage);
      }
    }

    // Option 2: Check for dedicated image fields
    const imageUrl =
      item.imageUrl?.large ||
      item.image_url?.large ||
      item.largeImageUrl ||
      item.image?.url ||
      item.imageUrl ||
      item.image_url ||
      item.thumbnail ||
      '';

    return this.upscaleImageUrl(imageUrl);
  }

  // 🔥 NEW: Upscale image URL if it has size parameters
  private upscaleImageUrl(url: string): string {
    if (!url) return '';

    // Farfetch images often have size parameters like w=300 or width=300
    // Replace with larger sizes for better quality
    let upscaled = url
      .replace(/[?&]w=\d+/g, '?w=1000') // Width parameter
      .replace(/[?&]width=\d+/g, '?width=1000')
      .replace(/[?&]h=\d+/g, '&h=1000') // Height parameter
      .replace(/[?&]height=\d+/g, '&height=1000')
      .replace(/[?&]size=\d+/g, '?size=1000')
      .replace(/_\d+x\d+\./g, '_1000x1000.') // Some use _300x300.jpg format
      .replace(/\/thumb\//g, '/large/') // Replace thumb directory with large
      .replace(/\/small\//g, '/large/')
      .replace(/\/medium\//g, '/large/');

    // Clean up double question marks if any
    upscaled = upscaled.replace(/\?\?/g, '?').replace(/\?&/g, '?');

    return upscaled;
  }

  // 🔥 NEW: Calculate how relevant the product is to the search query
  private calculateRelevance(item: any, query: string): number {
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(' ').filter((w) => w.length > 2);

    const productName = (item.name || '').toLowerCase();
    const productDesc = (item.shortDescription || '').toLowerCase();
    const productBrand = (item.brand?.name || item.brand || '').toLowerCase();
    const productCategory = (item.category || '').toLowerCase();

    let score = 0;

    // Check if query words appear in product name (highest weight)
    queryWords.forEach((word) => {
      if (productName.includes(word)) score += 0.3;
    });

    // Check if query words appear in description (medium weight)
    queryWords.forEach((word) => {
      if (productDesc.includes(word)) score += 0.15;
    });

    // Check if query words appear in category (medium weight)
    queryWords.forEach((word) => {
      if (productCategory.includes(word)) score += 0.1;
    });

    // Brand match (low weight, but still relevant)
    queryWords.forEach((word) => {
      if (productBrand.includes(word)) score += 0.05;
    });

    // Bonus: Exact phrase match
    if (productName.includes(queryLower)) score += 0.4;

    return Math.min(score, 1.0); // Cap at 1.0
  }
}
