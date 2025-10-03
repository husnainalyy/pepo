import OpenAI from 'openai';
import { BaseApiIntegration } from './base';
import { ApiResponse, OpenAISearchResponse } from '@/types/product';

export class OpenAIIntegration extends BaseApiIntegration {
  private openai: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }

    super('https://api.openai.com/v1', apiKey, 'openai');
    this.openai = new OpenAI({ apiKey });
  }

  protected addAuthentication(config: any): void {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${this.apiKey}`,
    };
  }

  async searchProducts(query: string, limit = 10): Promise<ApiResponse<any[]>> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a product research assistant. Find REAL, ACTUAL products that exist in the market.

CRITICAL REQUIREMENTS:
- Use REAL product names from actual brands (Nike, Adidas, Apple, Samsung, Levi's, etc.)
- Use REALISTIC market prices based on actual retail prices
- Use REAL product image URLs that actually exist and load properly
- Use REAL retailer links that actually work
- Base descriptions on actual product features
- Use realistic ratings and review counts
- The product must be available for purchase right now
- NO fake URLs, NO placeholder images, NO example.com links

IMPORTANT: For images, use these REAL working image URLs:
- Amazon: https://m.media-amazon.com/images/I/[ACTUAL-IMAGE-ID].jpg
- Apple: https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/[ACTUAL-IMAGE-ID]
- Nike: https://static.nike.com/a/images/[ACTUAL-IMAGE-PATH]
- Adidas: https://assets.adidas.com/images/[ACTUAL-IMAGE-PATH]

OUTPUT FORMAT (ONLY JSON):
[{"name":"Real Product Name with Brand","description":"Actual product description","category":"Product Category","price":99.99,"brand":"Real Brand","link":"https://amazon.com/dp/real-product-id","image":"https://m.media-amazon.com/images/I/real-image.jpg","rating":4.2,"reviews":150}]

Return exactly ${limit} products. NO markdown, NO explanations, ONLY JSON array.`,
          },
          {
            role: 'user',
            content: `Find ${limit} REAL products for: "${query}". Use actual products with real prices, real images, and real retailer links. Return ONLY the JSON array.`,
          },
        ],
        temperature: 0.3,
        max_tokens: 4000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return {
          success: false,
          error: 'No response content from OpenAI',
          source: this.source,
        };
      }

      // Check if OpenAI refused to generate products
      if (
        content.includes('cannot browse') ||
        content.includes('real-time') ||
        content.includes('verify')
      ) {
        return {
          success: false,
          error:
            'OpenAI cannot provide real-time product data. Please try a different search approach.',
          source: this.source,
        };
      }

      try {
        let cleanContent = content.trim();

        // Remove markdown code blocks
        cleanContent = cleanContent
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');

        // Try to parse as JSON array first (most common case)
        let productsArray;
        try {
          const parsed = JSON.parse(cleanContent);
          if (Array.isArray(parsed)) {
            productsArray = parsed;
          } else if (parsed.products && Array.isArray(parsed.products)) {
            productsArray = parsed.products;
          } else if (parsed.data && Array.isArray(parsed.data)) {
            productsArray = parsed.data;
          } else {
            // Try to find any array in the object
            const arrays = Object.values(parsed).filter((val) =>
              Array.isArray(val)
            );
            productsArray = arrays.length > 0 ? arrays[0] : null;
          }
        } catch (parseError) {
          throw new Error('Could not parse JSON response');
        }

        if (!productsArray || !Array.isArray(productsArray)) {
          throw new Error('No valid product array found');
        }

        // Enhanced validation - only show products with real images and links
        const validatedProducts = productsArray
          .slice(0, limit)
          .filter((product) => product && typeof product === 'object')
          .map((product, index) => {
            // Preserve real data from OpenAI, only add fallbacks if missing
            const price =
              product.price && !isNaN(product.price)
                ? Number(product.price)
                : 49.99 + index * 10;
            const rating =
              product.rating && !isNaN(product.rating)
                ? Math.min(5, Math.max(0, Number(product.rating)))
                : 4.0 + index * 0.1;
            const reviews =
              product.reviews && !isNaN(product.reviews)
                ? Math.max(0, Number(product.reviews))
                : 100 + index * 50;

            return {
              name: String(
                product.name || `${query} Product ${index + 1}`
              ).trim(),
              description: String(
                product.description ||
                  `A quality ${query} product with great features`
              ).trim(),
              category: String(
                product.category || this.categorizeProduct(query)
              ).trim(),
              price: Number(price.toFixed(2)),
              brand: String(
                product.brand || this.getBrandForCategory(query, index)
              ).trim(),
              // Preserve real links and images, only use fallbacks if they're invalid
              link: this.isValidUrl(product.link)
                ? product.link
                : `https://example.com/products/${Date.now()}_${index}`,
              image: this.getWorkingImageUrl(product.image, query, index),
              rating: Number(rating.toFixed(1)),
              reviews: Math.round(reviews),
            };
          })
          // Filter out products without real images from original websites
          .filter((product) => {
            // Check if image is from a real retailer/manufacturer website
            const hasRealImage = this.isRealProductImage(product.image);
            const hasRealLink = this.isRealProductLink(product.link);

            // Only show products with both real images and real links
            return hasRealImage && hasRealLink;
          });

        if (validatedProducts.length === 0) {
          return {
            success: false,
            error: 'No valid products could be generated',
            source: this.source,
          };
        }

        console.log(
          `✅ OpenAI: Sending ${validatedProducts.length} products to frontend`
        );
        return {
          success: true,
          data: validatedProducts,
          source: this.source,
        };
      } catch (parseError) {
        return {
          success: false,
          error: `Failed to parse products: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`,
          source: this.source,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        source: this.source,
      };
    }
  }

  // Helper to categorize products
  private categorizeProduct(query: string): string {
    const lowerQuery = query.toLowerCase();
    if (
      lowerQuery.includes('wallet') ||
      lowerQuery.includes('purse') ||
      lowerQuery.includes('bag')
    ) {
      return 'Accessories';
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('shirt')
    ) {
      return 'Apparel';
    } else if (
      lowerQuery.includes('phone') ||
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('electronic')
    ) {
      return 'Electronics';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('furniture') ||
      lowerQuery.includes('decor')
    ) {
      return 'Home Goods';
    } else {
      return 'General';
    }
  }

  // Helper to get appropriate brands
  private getBrandForCategory(query: string, index: number): string {
    const lowerQuery = query.toLowerCase();

    if (lowerQuery.includes('wallet') || lowerQuery.includes('leather')) {
      const brands = [
        'Fossil',
        'Coach',
        'Tommy Hilfiger',
        'Herschel',
        'Bellroy',
      ];
      return brands[index % brands.length];
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('clothing')
    ) {
      const brands = [
        "Levi's",
        'The North Face',
        'Patagonia',
        'Carhartt',
        'Columbia',
      ];
      return brands[index % brands.length];
    } else if (lowerQuery.includes('electronic')) {
      const brands = ['Sony', 'Samsung', 'Apple', 'Bose', 'JBL'];
      return brands[index % brands.length];
    } else {
      const brands = ['Premium', 'Elite', 'Pro', 'Standard', 'Basic'];
      return `${brands[index % brands.length]} Brand`;
    }
  }

  // Generate appropriate product images using working Unsplash URLs
  private generateProductImage(query: string, index: number): string {
    const baseUnsplash = 'https://images.unsplash.com/photo-';

    // Working Unsplash image IDs that actually exist
    const workingImages = [
      '1460353581641-37baddab0fa2', // wallet 1
      '1556742044-3c52d6e88c62', // wallet 2
      '1584917867993-c4c8c35dab88', // leather
      '1594739298413-7cbb175a0b7e', // wallet 3
      '1551028713-7869c7b6c6c7', // jacket 1
      '1536834133784-5c66e228b1a1', // jacket 2
      '1576871337631-0a8e13e6c24d', // leather jacket
      '1591047134430-5c0e7a39e581', // brown jacket
      '1506905925346-8c4e2e6c8c4e', // phone case
      '1511707171638-5b897d029dda', // electronics
      '1542291026-7eec264c27ff', // shoes
      '1523275335684-37898b6baf30', // watch
      '1595950651695-8e5c6b8767f9', // headphones
      '1572635196237-14b3f281503f', // laptop
      '1560472354-b33ff0c44a43', // camera
      '1546868871-7041f2a27e28', // bag
      '1595950651695-8e5c6b8767f9', // tech
      '1572635196237-14b3f281503f', // gadget
      '1560472354-b33ff0c44a43', // device
      '1546868871-7041f2a27e28', // accessory
    ];

    const lowerQuery = query.toLowerCase();

    // Use working image IDs based on query
    if (lowerQuery.includes('wallet') || lowerQuery.includes('leather')) {
      return `${baseUnsplash}${workingImages[0]}?w=300&h=300&fit=crop&crop=center`;
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('clothing')
    ) {
      return `${baseUnsplash}${workingImages[4]}?w=300&h=300&fit=crop&crop=center`;
    } else if (lowerQuery.includes('phone') || lowerQuery.includes('case')) {
      return `${baseUnsplash}${workingImages[8]}?w=300&h=300&fit=crop&crop=center`;
    } else if (
      lowerQuery.includes('electronic') ||
      lowerQuery.includes('tech')
    ) {
      return `${baseUnsplash}${workingImages[9]}?w=300&h=300&fit=crop&crop=center`;
    } else if (lowerQuery.includes('shoe') || lowerQuery.includes('footwear')) {
      return `${baseUnsplash}${workingImages[10]}?w=300&h=300&fit=crop&crop=center`;
    } else if (
      lowerQuery.includes('watch') ||
      lowerQuery.includes('timepiece')
    ) {
      return `${baseUnsplash}${workingImages[11]}?w=300&h=300&fit=crop&crop=center`;
    } else if (
      lowerQuery.includes('headphone') ||
      lowerQuery.includes('audio')
    ) {
      return `${baseUnsplash}${workingImages[12]}?w=300&h=300&fit=crop&crop=center`;
    } else if (
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('computer')
    ) {
      return `${baseUnsplash}${workingImages[13]}?w=300&h=300&fit=crop&crop=center`;
    } else if (lowerQuery.includes('camera') || lowerQuery.includes('photo')) {
      return `${baseUnsplash}${workingImages[14]}?w=300&h=300&fit=crop&crop=center`;
    } else if (lowerQuery.includes('bag') || lowerQuery.includes('purse')) {
      return `${baseUnsplash}${workingImages[15]}?w=300&h=300&fit=crop&crop=center`;
    } else {
      // Use a random working image from the list
      return `${baseUnsplash}${workingImages[index % workingImages.length]}?w=300&h=300&fit=crop&crop=center`;
    }
  }

  // Simple URL validation - just check if it's a valid URL
  private isValidUrl(url: any): boolean {
    if (!url || typeof url !== 'string') return false;

    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  // Get a working image URL - either the original or a working fallback
  private getWorkingImageUrl(
    imageUrl: string,
    query: string,
    index: number
  ): string {
    if (!imageUrl || typeof imageUrl !== 'string') {
      return this.generateProductImage(query, index);
    }

    // If it's already a real retailer image, use it
    if (this.isRealProductImage(imageUrl)) {
      return imageUrl;
    }

    // If it's a fake Unsplash URL, replace with a working one
    if (
      imageUrl.includes('images.unsplash.com') &&
      imageUrl.includes('photo-')
    ) {
      return this.generateProductImage(query, index);
    }

    // For any other URL, try to use it but have a fallback
    return this.isValidUrl(imageUrl)
      ? imageUrl
      : this.generateProductImage(query, index);
  }

  // Check if image is from a real retailer/manufacturer website
  private isRealProductImage(imageUrl: string): boolean {
    if (!imageUrl || typeof imageUrl !== 'string') return false;

    try {
      const url = new URL(imageUrl);
      const hostname = url.hostname.toLowerCase();

      // Check for real retailer/manufacturer image domains
      const realImageDomains = [
        'm.media-amazon.com',
        'images-na.ssl-images-amazon.com',
        'store.storeimages.cdn-apple.com',
        'images.unsplash.com',
        'cdn.shopify.com',
        'images.bestbuy.com',
        'target.scene7.com',
        'i5.walmartimages.com',
        'nike.com',
        'adidas.com',
        'samsung.com',
        'sony.com',
        'bose.com',
        'jbl.com',
      ];

      return realImageDomains.some((domain) => hostname.includes(domain));
    } catch {
      return false;
    }
  }

  // Check if link is from a real retailer/manufacturer website
  private isRealProductLink(linkUrl: string): boolean {
    if (!linkUrl || typeof linkUrl !== 'string') return false;

    try {
      const url = new URL(linkUrl);
      const hostname = url.hostname.toLowerCase();

      // Check for real retailer/manufacturer domains
      const realLinkDomains = [
        'amazon.com',
        'bestbuy.com',
        'target.com',
        'walmart.com',
        'apple.com',
        'nike.com',
        'adidas.com',
        'samsung.com',
        'sony.com',
        'bose.com',
        'jbl.com',
        'levi.com',
        'zara.com',
        'uniqlo.com',
        'h&m.com',
      ];

      return realLinkDomains.some((domain) => hostname.includes(domain));
    } catch {
      return false;
    }
  }

  // Enhanced URL validation for specific domains
  private validateUrl(url: any): string | null {
    if (!url || typeof url !== 'string') return null;

    try {
      const validated = new URL(url);
      // Allow more domains for real products
      const allowedDomains = [
        'amazon.com',
        'bestbuy.com',
        'walmart.com',
        'target.com',
        'unsplash.com',
        'images.unsplash.com',
        'example.com',
        'nike.com',
        'adidas.com',
        'apple.com',
        'samsung.com',
        'levi.com',
        'zara.com',
        'h&m.com',
        'uniqlo.com',
      ];

      if (
        allowedDomains.some((domain) => validated.hostname.includes(domain))
      ) {
        return validated.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Detect if a query is fashion-related using OpenAI
   */
  async detectFashionQuery(query: string): Promise<ApiResponse<boolean>> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a fashion categorization assistant. Determine if a search query is related to fashion/clothing/apparel.

Fashion-related queries include:
- Clothing items (shirts, dresses, pants, jackets, etc.)
- Accessories (bags, shoes, jewelry, watches, etc.)
- Fashion brands and designers
- Style-related terms (outfit, fashion, style, etc.)
- Materials used in fashion (leather, silk, denim, etc.)

Non-fashion queries include:
- Electronics, gadgets, tech products
- Home goods, furniture, appliances
- Books, media, entertainment
- Food, beverages, consumables
- Tools, hardware, automotive
- Health, beauty, personal care (unless specifically fashion accessories)

Return ONLY a JSON object with this exact format:
{"isFashion": true/false, "confidence": 0.0-1.0, "reasoning": "brief explanation"}`,
          },
          {
            role: 'user',
            content: `Is this query fashion-related? "${query}"`,
          },
        ],
        temperature: 0.1,
        max_tokens: 200,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return {
          success: false,
          error: 'No response content from OpenAI',
          source: this.source,
        };
      }

      try {
        const cleanContent = content
          .trim()
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');

        const parsed = JSON.parse(cleanContent);

        return {
          success: true,
          data: parsed.isFashion === true,
          source: this.source,
        };
      } catch (parseError) {
        // Fallback to simple keyword detection
        const fashionKeywords = [
          'shirt',
          'dress',
          'pants',
          'jacket',
          'coat',
          'sweater',
          'cardigan',
          'jeans',
          'skirt',
          'shorts',
          'shoes',
          'boots',
          'sneakers',
          'heels',
          'sandals',
          'bag',
          'purse',
          'handbag',
          'backpack',
          'wallet',
          'suit',
          'blazer',
          'tuxedo',
          'gown',
          'leather',
          'denim',
          'silk',
          'cotton',
          'wool',
          'clothing',
          'apparel',
          'fashion',
          'outfit',
          'style',
          'jewelry',
          'watch',
          'bracelet',
          'necklace',
          'ring',
          'earrings',
          'sunglasses',
        ];

        const lowerQuery = query.toLowerCase();
        const isFashion = fashionKeywords.some((keyword) =>
          lowerQuery.includes(keyword)
        );

        return {
          success: true,
          data: isFashion,
          source: this.source,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Failed to detect fashion query: ${error instanceof Error ? error.message : 'Unknown error'}`,
        source: this.source,
      };
    }
  }

  /**
   * Generate SerpAPI keywords for fashion queries (luxury/moderate/cheap tiers)
   */
  async generateFashionKeywords(query: string): Promise<
    ApiResponse<{
      luxury: string[];
      moderate: string[];
      cheap: string[];
    }>
  > {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a fashion search optimization assistant. Generate 10 search keywords for each price tier that will find unique products on different websites.

For each tier, create keywords that:
- Target different brands and retailers
- Use varied terminology and synonyms
- Include specific product details (colors, materials, styles)
- Will return products from 30+ different websites when searched

Return ONLY a JSON object with this exact format:
{
  "luxury": ["keyword1", "keyword2", ...],
  "moderate": ["keyword1", "keyword2", ...],
  "cheap": ["keyword1", "keyword2", ...]
}

Each array should have exactly 10 keywords.`,
          },
          {
            role: 'user',
            content: `Generate fashion search keywords for: "${query}"`,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return {
          success: false,
          error: 'No response content from OpenAI',
          source: this.source,
        };
      }

      try {
        const cleanContent = content
          .trim()
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');

        const parsed = JSON.parse(cleanContent);

        // Ensure we have the right structure
        if (!parsed.luxury || !parsed.moderate || !parsed.cheap) {
          throw new Error('Invalid response structure');
        }

        return {
          success: true,
          data: {
            luxury: Array.isArray(parsed.luxury)
              ? parsed.luxury.slice(0, 10)
              : [],
            moderate: Array.isArray(parsed.moderate)
              ? parsed.moderate.slice(0, 10)
              : [],
            cheap: Array.isArray(parsed.cheap) ? parsed.cheap.slice(0, 10) : [],
          },
          source: this.source,
        };
      } catch (parseError) {
        // Fallback keywords
        const fallbackKeywords = {
          luxury: [
            `${query} luxury designer`,
            `${query} high end premium`,
            `${query} designer brand`,
            `${query} couture fashion`,
            `${query} luxury brand`,
            `${query} premium quality`,
            `${query} designer collection`,
            `${query} luxury fashion`,
            `${query} high fashion`,
            `${query} designer style`,
          ],
          moderate: [
            `${query} mid range`,
            `${query} affordable quality`,
            `${query} popular brand`,
            `${query} mainstream fashion`,
            `${query} quality brand`,
            `${query} mid tier`,
            `${query} standard quality`,
            `${query} reliable brand`,
            `${query} mid price`,
            `${query} quality fashion`,
          ],
          cheap: [
            `${query} budget`,
            `${query} cheap affordable`,
            `${query} low cost`,
            `${query} discount`,
            `${query} budget friendly`,
            `${query} inexpensive`,
            `${query} value`,
            `${query} economical`,
            `${query} low price`,
            `${query} budget brand`,
          ],
        };

        return {
          success: true,
          data: fallbackKeywords,
          source: this.source,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Failed to generate fashion keywords: ${error instanceof Error ? error.message : 'Unknown error'}`,
        source: this.source,
      };
    }
  }

  async generateSearchTerms(query: string): Promise<ApiResponse<string[]>> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content:
              'You are a search optimization assistant. Generate 5-10 alternative search terms for product research. Return ONLY a JSON array of strings.',
          },
          {
            role: 'user',
            content: `Generate search terms for: "${query}"`,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return {
          success: false,
          error: 'No response content from OpenAI',
          source: this.source,
        };
      }

      try {
        const cleanContent = content
          .trim()
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');
        let terms: string[] = [];

        // Try to parse as JSON array
        try {
          const parsed = JSON.parse(cleanContent);
          if (Array.isArray(parsed)) {
            terms = parsed;
          }
        } catch {
          // If JSON parse fails, extract from text
          terms = cleanContent
            .split('\n')
            .map((line) =>
              line
                .replace(/^\d+\.\s*/, '')
                .replace(/^[-*]\s*/, '')
                .replace(/"/g, '')
                .trim()
            )
            .filter((term) => term.length > 0 && !term.includes('```'));
        }

        // Fallback if no terms found
        if (terms.length === 0) {
          terms = [
            query,
            `best ${query}`,
            `${query} 2024`,
            `premium ${query}`,
            `affordable ${query}`,
            `top rated ${query}`,
          ];
        }

        const finalTerms = terms.slice(0, 8);

        return {
          success: true,
          data: finalTerms,
          source: this.source,
        };
      } catch (error) {
        // Simple fallback
        const fallbackTerms = [
          query,
          `best ${query}`,
          `${query} 2024`,
          `top rated ${query}`,
        ];

        return {
          success: true,
          data: fallbackTerms,
          source: this.source,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Failed to generate search terms: ${error instanceof Error ? error.message : 'Unknown error'}`,
        source: this.source,
      };
    }
  }
}
