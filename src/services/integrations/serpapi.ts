import { BaseApiIntegration } from './base';
import { ApiResponse } from '@/types/product';

export class SerpApiIntegration extends BaseApiIntegration {
  constructor() {
    const apiKey = process.env.SERPAPI_API_KEY;
    if (!apiKey) {
      throw new Error('SERPAPI_API_KEY environment variable is required');
    }

    super('https://serpapi.com', apiKey, 'serpapi');
  }

  protected addAuthentication(_config: any): void {
    // SerpAPI uses query parameters for authentication
  }

  /**
   * Fetch detailed product information including seller links using Google Immersive Product API
   * This is the second step that provides direct retailer links
   */
  private async fetchProductDetails(
    pageToken: string,
    productTitle: string
  ): Promise<any> {
    try {
      const searchParams = new URLSearchParams({
        engine: 'google_immersive_product',
        page_token: pageToken,
        api_key: this.apiKey,
      });

      console.log(
        `🔎 Fetching immersive product for: ${productTitle.substring(0, 40)}...`
      );

      const response = await this.makeRequest(
        `/search.json?${searchParams.toString()}`
      );

      if (!response.success) {
        console.error(`❌ Failed to fetch immersive product:`, response.error);
        return null;
      }

      return response.data;
    } catch (error) {
      console.error(`❌ Error fetching immersive product:`, error);
      return null;
    }
  }

  async searchProducts(query: string, limit = 15): Promise<ApiResponse<any[]>> {
    try {
      console.log(
        `🔍 SerpAPI: Starting TWO-STEP search for "${query}" with limit ${limit}`
      );
      console.log(
        `⚠️  This will make ${limit + 1} API calls (1 shopping + ${limit} immersive products)`
      );

      if (!this.apiKey || this.apiKey === 'your_serpapi_key_here') {
        const errorMsg =
          'SerpAPI key not configured. Please add SERPAPI_API_KEY to .env.local';
        console.error('❌ SerpAPI Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // Use Google Shopping API - request more initial results to account for filtering
      const searchParams = new URLSearchParams({
        q: query,
        engine: 'google_shopping',
        api_key: this.apiKey,
        num: '60', // Maximum allowed by SerpAPI for better selection
        gl: 'us',
        hl: 'en',
        location: 'Austin, Texas, United States',
      });

      console.log(`📡 STEP 1: Making shopping search request...`);

      const response = await this.makeRequest(
        `/search.json?${searchParams.toString()}`
      );

      if (!response.success) {
        const errorMsg = `SerpAPI request failed: ${response.error}`;
        console.error('❌ SerpAPI Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      const data = response.data as any;
      const shoppingResults = data.shopping_results || [];

      console.log(
        `🔍 SerpAPI: Shopping results found: ${shoppingResults.length}`
      );

      if (!Array.isArray(shoppingResults)) {
        const errorMsg = `Expected shopping_results to be an array, got ${typeof shoppingResults}`;
        console.error('❌ SerpAPI Error:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      if (shoppingResults.length === 0) {
        const errorMsg =
          'No shopping results found. This could mean: 1) No products match your query, 2) SerpAPI quota exceeded, 3) Invalid API key, or 4) Query blocked by Google';
        console.warn('⚠️ SerpAPI Warning:', errorMsg);
        return {
          success: false,
          error: errorMsg,
          source: this.source,
        };
      }

      // STEP 2: Fetch detailed product information for each item (parallel calls)
      // Prioritize products that have immersive_product_page_token (better chance of direct links)
      const productsWithToken = shoppingResults.filter(
        (item: any) => item.immersive_product_page_token
      );
      const productsWithoutToken = shoppingResults.filter(
        (item: any) => !item.immersive_product_page_token
      );

      console.log(
        `📊 Found ${productsWithToken.length} products with immersive tokens, ${productsWithoutToken.length} without`
      );

      // Prioritize products with tokens, then fill with others if needed
      const prioritizedProducts = [
        ...productsWithToken,
        ...productsWithoutToken,
      ];
      const productsToFetch = prioritizedProducts.slice(0, limit);

      console.log(
        `📡 STEP 2: Fetching immersive product data for ${productsToFetch.length} products...`
      );
      const productDetailsPromises = productsToFetch.map((item: any) =>
        item.immersive_product_page_token
          ? this.fetchProductDetails(
              item.immersive_product_page_token,
              item.title || 'Unknown'
            )
          : Promise.resolve(null)
      );

      const productDetails = await Promise.all(productDetailsPromises);

      console.log(
        `✅ Fetched ${productDetails.filter((d) => d !== null).length}/${productsToFetch.length} product details`
      );

      // STEP 3: Combine shopping results with detailed product data
      const products = productsToFetch.map((item: any, index: number) => {
        const details = productDetails[index];

        console.log(
          `🔍 Processing product ${index + 1}: ${item.title?.substring(0, 50)}`
        );

        // DEBUG: Log product details structure for first product
        if (index === 0 && details) {
          console.log(
            '📦 PRODUCT API RESPONSE (first product):',
            JSON.stringify(details, null, 2)
          );
        }

        // Extract direct retailer links from immersive product data
        let productLink = '';
        let linkSource = '';
        let isDirectRetailerLink = false;
        let bestPrice =
          item.extracted_price || this.parsePrice(item.price) || 0;
        let retailerName = item.source || 'Unknown';

        // Option 1: Check stores from Immersive Product API (product_results.stores)
        if (
          details?.product_results?.stores &&
          Array.isArray(details.product_results.stores)
        ) {
          console.log(
            `📋 Found ${details.product_results.stores.length} stores for "${item.title?.substring(0, 40)}"`
          );

          // Log all sellers for debugging
          details.product_results.stores.forEach((seller: any, idx: number) => {
            const isValid = seller.link
              ? this.isValidRetailerLink(seller.link)
              : false;
            console.log(
              `   Store ${idx + 1}: ${seller.name} | Valid: ${isValid} | ${seller.link?.substring(0, 80)}...`
            );
          });

          const validSellers = details.product_results.stores.filter(
            (seller: any) =>
              seller.link && this.isValidRetailerLink(seller.link)
          );

          if (validSellers.length > 0) {
            // Sort by price (lowest first)
            validSellers.sort((a: any, b: any) => {
              const priceA =
                a.extracted_price || this.parsePrice(a.price) || Infinity;
              const priceB =
                b.extracted_price || this.parsePrice(b.price) || Infinity;
              return priceA - priceB;
            });

            const bestSeller = validSellers[0];
            productLink = bestSeller.link;
            linkSource = `immersive_online_seller`;
            isDirectRetailerLink = true;
            bestPrice =
              bestSeller.extracted_price ||
              this.parsePrice(bestSeller.price) ||
              bestPrice;
            retailerName = bestSeller.name || retailerName;
            console.log(
              `✅ Direct link from ${bestSeller.name}: $${bestPrice} | ${productLink.substring(0, 60)}...`
            );
          }
        }

        // No other fallbacks needed - stores field is the correct one

        // If no valid direct link found after fetching immersive details, skip this product
        if (!productLink) {
          console.log(
            `❌ No direct link found for "${item.title?.substring(0, 50)}..." even after Immersive API call - SKIPPED`
          );
          return null;
        }

        console.log(`🔗 Using link from: ${linkSource}`);

        // Extract image
        const productImage = item.thumbnail || item.image || '';

        // Extract brand
        let brand = this.extractBrand(item.title || '');
        if (item.source && brand === 'Unknown') {
          brand = item.source;
        }

        // Use the best price we found (from sellers or main item)
        const price =
          bestPrice || this.parsePrice(item.extracted_price || item.price) || 0;

        return {
          name: item.title || `Product ${index + 1}`,
          description: item.description || item.snippet || '',
          category: this.categorizeProduct(query),
          price: price,
          brand: brand,
          link: productLink,
          image: productImage,
          rating: this.parseRating(item.rating),
          reviews: this.parseReviews(item.reviews),
          source: 'serpapi',
          rawData: {
            source: item.source,
            delivery: item.delivery,
            shipping: item.shipping,
            retailerName: retailerName,
            linkSource: linkSource,
            isDirectRetailerLink: isDirectRetailerLink,
          },
        };
      });

      // Filter out null products (no valid link) and products without images
      const validProducts = products
        .filter((product): product is NonNullable<typeof product> => {
          if (!product) return false; // Skip products that returned null
          const hasImage = product.image && product.image.trim() !== '';
          const hasLink = product.link && product.link.trim() !== '';
          const hasDirectLink = product.rawData?.isDirectRetailerLink === true;
          return hasImage && hasLink && hasDirectLink;
        })
        .slice(0, limit);

      // Summary of two-step process
      const apiCallsMade = 1 + productsToFetch.length;
      const successRate =
        products.length > 0
          ? ((validProducts.length / products.length) * 100).toFixed(1)
          : '0';
      console.log(`\n📊 TWO-STEP SEARCH SUMMARY (Immersive Product API):`);
      console.log(
        `   Shopping Results: ${shoppingResults.length} initial products`
      );
      console.log(
        `   Products with Immersive Tokens: ${productsWithToken.length}`
      );
      console.log(
        `   API Calls Made: ${apiCallsMade} (1 shopping + ${productsToFetch.length} immersive)`
      );
      console.log(
        `   Valid Products with Direct Links: ${validProducts.length}`
      );
      console.log(
        `   Success Rate: ${successRate}% (${validProducts.length}/${productsToFetch.length} attempted)`
      );
      console.log(
        `   Estimated Cost: ~$${(apiCallsMade * 0.005).toFixed(3)} (at $0.005/call)\n`
      );

      if (validProducts.length === 0) {
        return {
          success: false,
          error:
            'No products found with direct retailer links and images. Try a different search query.',
          source: this.source,
        };
      }

      return {
        success: true,
        data: validProducts,
        source: this.source,
      };
    } catch (error) {
      const errorMsg = `SerpAPI error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error('❌ SerpAPI Error:', errorMsg);
      return {
        success: false,
        error: errorMsg,
        source: this.source,
      };
    }
  }

  private createDirectRetailerLink(item: any): string | null {
    if (!item.source || !item.title) return null;

    const retailer = item.source.toLowerCase();
    const productTitle = item.title;
    const encodedTitle = encodeURIComponent(productTitle);

    // Create direct retailer URLs based on known patterns
    const retailerUrlPatterns: { [key: string]: string } = {
      amazon: `https://www.amazon.com/s?k=${encodedTitle}`,
      walmart: `https://www.walmart.com/search?q=${encodedTitle}`,
      target: `https://www.target.com/s?searchTerm=${encodedTitle}`,
      'best buy': `https://www.bestbuy.com/site/searchpage.jsp?st=${encodedTitle}`,
      nike: `https://www.nike.com/w?q=${encodedTitle}`,
      adidas: `https://www.adidas.com/us/search?q=${encodedTitle}`,
      "dick's sporting goods": `https://www.dickssportinggoods.com/search/SearchDisplay?searchTerm=${encodedTitle}`,
      'academy sports + outdoors': `https://www.academy.com/s/browse/${encodedTitle}`,
      rei: `https://www.rei.com/search?q=${encodedTitle}`,
      'foot locker': `https://www.footlocker.com/search?q=${encodedTitle}`,
      'champs sports': `https://www.champssports.com/search?q=${encodedTitle}`,
      fanatics: `https://www.fanatics.com/search?q=${encodedTitle}`,
      'world soccer shop': `https://www.worldsoccershop.com/search?q=${encodedTitle}`,
      'soccer.com': `https://www.soccer.com/search/search.jsp?q=${encodedTitle}`,
      ebay: `https://www.ebay.com/sch/i.html?_nkw=${encodedTitle}`,
      etsy: `https://www.etsy.com/search?q=${encodedTitle}`,
      wayfair: `https://www.wayfair.com/keyword.php?keyword=${encodedTitle}`,
      overstock: `https://www.overstock.com/search?keywords=${encodedTitle}`,
      'home depot': `https://www.homedepot.com/s/${encodedTitle}`,
      lowes: `https://www.lowes.com/search?searchTerm=${encodedTitle}`,
      macys: `https://www.macys.com/shop/featured/${encodedTitle}`,
      kohls: `https://www.kohls.com/search.jsp?search=${encodedTitle}`,
      costco: `https://www.costco.com/CatalogSearch?dept=All&keyword=${encodedTitle}`,
      newegg: `https://www.newegg.com/p/pl?d=${encodedTitle}`,
      'bh photo video': `https://www.bhphotovideo.com/c/search?q=${encodedTitle}`,
      zappos: `https://www.zappos.com/search?term=${encodedTitle}`,
      puma: `https://us.puma.com/us/en/search?q=${encodedTitle}`,
      'franklin sports': `https://www.franklinsports.com/search?q=${encodedTitle}`,
      'under armour': `https://www.underarmour.com/en-us/search/?q=${encodedTitle}`,
    };

    // Find matching retailer
    for (const [retailerKey, urlPattern] of Object.entries(
      retailerUrlPatterns
    )) {
      if (retailer.includes(retailerKey)) {
        return urlPattern;
      }
    }

    return null;
  }

  private createRetailerSearchUrl(
    source: string,
    query: string
  ): string | null {
    const retailerDomain = this.getRetailerDomain(source);
    if (!retailerDomain) return null;

    const encodedQuery = encodeURIComponent(query);
    return `https://${retailerDomain}/search?q=${encodedQuery}`;
  }

  private isValidRetailerLink(link: string): boolean {
    if (!link) return false;

    // Check if it's a Google redirect link (we want to avoid these for direct access)
    if (
      link.includes('google.com/shopping') ||
      link.includes('google.com/product') ||
      link.includes('google.com/url') ||
      link.includes('googleadservices.com') ||
      link.includes('/aclk?') ||
      link.includes('googleusercontent.com') ||
      link.includes('www.google.com/')
    ) {
      return false;
    }

    // Check if it's a direct retailer link
    const retailerDomains = [
      'amazon.com',
      'walmart.com',
      'bestbuy.com',
      'target.com',
      'ebay.com',
      'homedepot.com',
      'lowes.com',
      'macys.com',
      'kohls.com',
      'sears.com',
      'costco.com',
      'bhphotovideo.com',
      'newegg.com',
      'apple.com',
      'samsung.com',
      'nike.com',
      'adidas.com',
      'etsy.com',
      'wayfair.com',
      'overstock.com',
      'fanatics.com',
      'soccer.com',
      'worldsoccershop.com',
      // Sports retailers
      'zappos.com',
      'footlocker.com',
      'champssports.com',
      'eastbay.com',
      'dickssportinggoods.com',
      'rei.com',
      'basspro.com',
      'cabelas.com',
      'academy.com',
      'modells.com',
      'sportsauthority.com',
      'lids.com',
      'lids.ca',
      'fcbarcelona.com',
      'store.fcbarcelona.com',
      // General retailers
      'oldnavy.com',
      'gap.com',
      'bananarepublic.com',
      'jcrew.com',
      'hm.com',
      'zara.com',
      'uniqlo.com',
      'forever21.com',
      // Home goods
      'bedbathandbeyond.com',
      'containerstore.com',
      'crateandbarrel.com',
      // Electronics
      'bestbuy.com',
      'frys.com',
      'microcenter.com',
      'tigerdirect.com',
      'franklinsports.com',
      'puma.com',
      'underarmour.com',
      'harmanaudio.com',
      'jbl.com',
    ];

    try {
      const url = new URL(link);
      const hostname = url.hostname.toLowerCase();

      return retailerDomains.some(
        (domain) => hostname.includes(domain) || hostname.endsWith('.' + domain)
      );
    } catch {
      // If URL parsing fails, do a simple string check
      const lowerLink = link.toLowerCase();
      return retailerDomains.some((domain) => lowerLink.includes(domain));
    }
  }

  private getRetailerDomain(source: string): string | null {
    // Map source names to actual domains
    const domainMap: { [key: string]: string } = {
      Amazon: 'amazon.com',
      Walmart: 'walmart.com',
      'Best Buy': 'bestbuy.com',
      Target: 'target.com',
      eBay: 'ebay.com',
      Nike: 'nike.com',
      Adidas: 'adidas.com',
      Fanatics: 'fanatics.com',
      'World Soccer Shop': 'worldsoccershop.com',
      'Soccer.com': 'soccer.com',
      Zappos: 'zappos.com',
      'Foot Locker': 'footlocker.com',
      'Champs Sports': 'champssports.com',
      Eastbay: 'eastbay.com',
      "Dick's Sporting Goods": 'dickssportinggoods.com',
      REI: 'rei.com',
      'Home Depot': 'homedepot.com',
      "Lowe's": 'lowes.com',
      "Macy's": 'macys.com',
      "Kohl's": 'kohls.com',
      Costco: 'costco.com',
      Newegg: 'newegg.com',
      'B&H Photo Video': 'bhphotovideo.com',
      'Academy Sports + Outdoors': 'academy.com',
      'Franklin Sports': 'franklinsports.com',
      PUMA: 'puma.com',
      'Under Armour': 'underarmour.com',
      ShopWSS: 'worldsoccershop.com',
    };

    return domainMap[source] || null;
  }

  private parsePrice(priceStr: string | number | undefined): number {
    if (!priceStr) return 0;

    if (typeof priceStr === 'number') {
      return priceStr;
    }

    // Handle various price formats: "$12.99", "12.99", "US$12.99", etc.
    const match = priceStr.match(/(\d+[,.]?\d*\.?\d*)/);
    if (match) {
      return parseFloat(match[1].replace(/,/g, ''));
    }
    return 0;
  }

  private parseRating(ratingStr: string | number | undefined): number {
    if (!ratingStr) return 0;

    const ratingString =
      typeof ratingStr === 'number' ? ratingStr.toString() : ratingStr;
    const match = ratingString.match(/(\d+\.?\d*)/);
    if (match) {
      return Math.min(5, Math.max(0, parseFloat(match[1])));
    }
    return 0;
  }

  private parseReviews(reviewsStr: string | number | undefined): number {
    if (!reviewsStr) return 0;

    const reviewsString =
      typeof reviewsStr === 'number' ? reviewsStr.toString() : reviewsStr;
    const match = reviewsString.match(/(\d+)/);
    if (match) {
      return parseInt(match[1]);
    }
    return 0;
  }

  private extractBrand(title: string): string {
    const commonBrands = [
      'Nike',
      'Adidas',
      'Puma',
      'Wilson',
      'Franklin',
      'Spalding',
      'Under Armour',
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

    if (lowerQuery.includes('soccer') || lowerQuery.includes('football')) {
      return 'Sports Equipment';
    } else if (
      lowerQuery.includes('kit') ||
      lowerQuery.includes('jersey') ||
      lowerQuery.includes('shirt')
    ) {
      return 'Sports Apparel';
    } else if (
      lowerQuery.includes('phone') ||
      lowerQuery.includes('case') ||
      lowerQuery.includes('mobile')
    ) {
      return 'Phone Accessories';
    } else if (
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('clothing')
    ) {
      return 'Apparel';
    } else if (lowerQuery.includes('shoe') || lowerQuery.includes('footwear')) {
      return 'Footwear';
    } else if (
      lowerQuery.includes('watch') ||
      lowerQuery.includes('timepiece')
    ) {
      return 'Watches';
    } else if (
      lowerQuery.includes('headphone') ||
      lowerQuery.includes('audio')
    ) {
      return 'Audio';
    } else if (
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('computer')
    ) {
      return 'Electronics';
    } else if (lowerQuery.includes('camera') || lowerQuery.includes('photo')) {
      return 'Cameras';
    } else if (
      lowerQuery.includes('bag') ||
      lowerQuery.includes('purse') ||
      lowerQuery.includes('wallet')
    ) {
      return 'Accessories';
    } else if (
      lowerQuery.includes('home') ||
      lowerQuery.includes('furniture') ||
      lowerQuery.includes('decor')
    ) {
      return 'Home & Garden';
    } else if (
      lowerQuery.includes('kitchen') ||
      lowerQuery.includes('cookware') ||
      lowerQuery.includes('appliance')
    ) {
      return 'Kitchen';
    } else {
      return 'General';
    }
  }
}
