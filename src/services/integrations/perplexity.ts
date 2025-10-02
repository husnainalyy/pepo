import { BaseApiIntegration } from './base';
import { AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/product';
import axios from 'axios';

interface PerplexityProductUrl {
  url: string;
  title: string;
  brand: string;
  priceCategory: 'luxury' | 'normal' | 'cheap';
  estimatedPrice?: number;
  snippet?: string;
}

interface PerplexityResponse {
  luxury: PerplexityProductUrl[];
  normal: PerplexityProductUrl[];
  cheap: PerplexityProductUrl[];
}

interface PerplexitySearchResult {
  url: string;
  title: string;
  date?: string;
}

interface PerplexityChatResponse {
  id: string;
  model: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  search_results?: PerplexitySearchResult[];
}

export class PerplexityIntegration extends BaseApiIntegration {
  private luxuryApiKey: string;
  private midRangeApiKey: string;
  private budgetApiKey: string;

  constructor() {
    // Primary API key for base class (use luxury as default)
    const apiKey =
      process.env.PERPLEXITY_LUXURY_API_KEY ||
      process.env.PERPLEXITY_API_KEY ||
      '';

    // Call super first (required for derived classes)
    super(
      'https://api.perplexity.ai',
      apiKey,
      'perplexity',
      30000 // 30 second timeout for Chat API (Sonar)
    );

    // 🔥 NEW: Dedicated API keys for each price tier
    this.luxuryApiKey =
      process.env.PERPLEXITY_LUXURY_API_KEY ||
      process.env.PERPLEXITY_API_KEY ||
      '';
    this.midRangeApiKey =
      process.env.PERPLEXITY_MIDRANGE_API_KEY ||
      process.env.PERPLEXITY_API_KEY ||
      '';
    this.budgetApiKey =
      process.env.PERPLEXITY_BUDGET_API_KEY ||
      process.env.PERPLEXITY_API_KEY ||
      '';

    if (!this.luxuryApiKey && !this.midRangeApiKey && !this.budgetApiKey) {
      console.warn('⚠️ No Perplexity API keys found in environment variables');
    } else {
      console.log(
        `✅ Perplexity API keys configured:\n` +
          `   💎 Luxury: ${this.luxuryApiKey ? this.luxuryApiKey.substring(0, 10) + '...' : 'Not set'}\n` +
          `   👔 Mid-range: ${this.midRangeApiKey ? this.midRangeApiKey.substring(0, 10) + '...' : 'Not set'}\n` +
          `   💰 Budget: ${this.budgetApiKey ? this.budgetApiKey.substring(0, 10) + '...' : 'Not set'}`
      );
    }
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
      // Strategy: Search for each brand individually with product-specific terms
      const allResults: PerplexityProductUrl[] = [];

      // Luxury brands with their official domains
      // Luxury brands split into two groups to reduce timeout risk & increase diversity
      console.log('🔍 Searching luxury brands Group A (Gucci, Prada)...');
      const luxuryDomainsA = ['gucci.com', 'prada.com'];
      const luxuryQueryA = `Show me 6 individual ${query} product pages from Gucci or Prada that I can buy right now. Each result must be a specific product with its own product ID (like -p-123456 or /pr/.../item-p-123456 or containing a model code), NOT category or collection pages.`;
      let luxuryResultsA: PerplexityProductUrl[] = [];
      try {
        luxuryResultsA = await this.searchPerplexity(
          luxuryQueryA,
          luxuryDomainsA,
          6,
          this.luxuryApiKey // 🔥 Use dedicated luxury API key
        );
        if (luxuryResultsA.length < 2) {
          // Fallback: simpler query
          const fallbackA = `${query} Gucci product page buy price`;
          console.log('⚙️ Luxury Group A fallback query:', fallbackA);
          const fallbackResults = await this.searchPerplexity(
            fallbackA,
            luxuryDomainsA,
            4,
            this.luxuryApiKey // 🔥 Use dedicated luxury API key
          );
          luxuryResultsA.push(...fallbackResults);
        }
        allResults.push(
          ...luxuryResultsA.map((r) => ({
            ...r,
            priceCategory: 'luxury' as const,
          }))
        );
      } catch (error: any) {
        console.error(`⚠️ Luxury Group A search failed: ${error.message}`);
      }

      console.log(
        '🔍 Searching luxury brands Group B (Louis Vuitton, Chanel, Dior)...'
      );
      const luxuryDomainsB = ['louisvuitton.com', 'chanel.com', 'dior.com'];
      const luxuryQueryB = `Show me 6 individual ${query} product pages from Louis Vuitton, Chanel, or Dior that I can buy now. Each must be a specific purchasable product page (not a listing) containing a product reference code or SKU format.`;
      let luxuryResultsB: PerplexityProductUrl[] = [];
      try {
        luxuryResultsB = await this.searchPerplexity(
          luxuryQueryB,
          luxuryDomainsB,
          6,
          this.luxuryApiKey // 🔥 Use dedicated luxury API key
        );
        if (luxuryResultsB.length < 2) {
          const fallbackB = `${query} product page Louis Vuitton Dior Chanel price`;
          console.log('⚙️ Luxury Group B fallback query:', fallbackB);
          const fallbackResults = await this.searchPerplexity(
            fallbackB,
            luxuryDomainsB,
            4,
            this.luxuryApiKey // 🔥 Use dedicated luxury API key
          );
          luxuryResultsB.push(...fallbackResults);
        }
        allResults.push(
          ...luxuryResultsB.map((r) => ({
            ...r,
            priceCategory: 'luxury' as const,
          }))
        );
      } catch (error: any) {
        console.error(`⚠️ Luxury Group B search failed: ${error.message}`);
      }

      // Mid-range brands - Split into 2 groups to avoid timeout
      console.log('🔍 Searching mid-range brands (Group 1: Fast Fashion)...');
      const midRangeDomains1 = ['zara.com', 'hm.com'];
      const midRangeQuery1 = `Show me 7 individual ${query} product pages from Zara or H&M that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /productpage.123456.html or /p-item-12345), NOT category pages (/cat/, /l1234.html) or listing pages. Include the exact price and product name for each item.`;
      try {
        const midRangeResults1 = await this.searchPerplexity(
          midRangeQuery1,
          midRangeDomains1,
          7,
          this.midRangeApiKey // 🔥 Use dedicated mid-range API key
        );
        if (midRangeResults1.length < 2) {
          const fallbackMid1 = `${query} Zara H&M product page price`;
          console.log('⚙️ Mid-range Group 1 fallback query:', fallbackMid1);
          const fallbackResults = await this.searchPerplexity(
            fallbackMid1,
            midRangeDomains1,
            5,
            this.midRangeApiKey // 🔥 Use dedicated mid-range API key
          );
          midRangeResults1.push(...fallbackResults);
        }
        allResults.push(
          ...midRangeResults1.map((r) => ({
            ...r,
            priceCategory: 'normal' as const,
          }))
        );
      } catch (error: any) {
        console.error(`⚠️ Mid-range Group 1 search failed: ${error.message}`);
      }

      console.log('🔍 Searching mid-range brands (Group 2: Contemporary)...');
      const midRangeDomains2 = ['asos.com', 'mango.com', 'urbanoutfitters.com'];
      const midRangeQuery2 = `Show me 7 individual ${query} product pages from ASOS, Mango, or Urban Outfitters that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /prd/12345 or /p-item-12345), NOT category pages (/cat/, /l1234.html) or listing pages. Include the exact price and product name for each item.`;
      try {
        const midRangeResults2 = await this.searchPerplexity(
          midRangeQuery2,
          midRangeDomains2,
          7,
          this.midRangeApiKey // 🔥 Use dedicated mid-range API key
        );
        if (midRangeResults2.length < 2) {
          const fallbackMid2 = `${query} ASOS Mango Urban Outfitters product page price`;
          console.log('⚙️ Mid-range Group 2 fallback query:', fallbackMid2);
          const fallbackResults = await this.searchPerplexity(
            fallbackMid2,
            midRangeDomains2,
            5,
            this.midRangeApiKey // 🔥 Use dedicated mid-range API key
          );
          midRangeResults2.push(...fallbackResults);
        }
        allResults.push(
          ...midRangeResults2.map((r) => ({
            ...r,
            priceCategory: 'normal' as const,
          }))
        );
      } catch (error: any) {
        console.error(`⚠️ Mid-range Group 2 search failed: ${error.message}`);
      }

      // Budget brands with their domains
      console.log('🔍 Searching budget brands with Sonar API...');
      const budgetDomains = [
        'shein.com',
        'forever21.com',
        'boohoo.com',
        'target.com',
        'walmart.com',
      ];
      const budgetQuery = `Show me 10 individual ${query} product pages from SHEIN, Forever 21, Boohoo, Target, or Walmart that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /p-12345678.html or /ip/item-name/12345 or /products/12345), NOT keyword search pages (/c/kp/) or browse pages (/browse/). Include the exact price and product name for each item.`;
      try {
        const budgetResults = await this.searchPerplexity(
          budgetQuery,
          budgetDomains,
          10,
          this.budgetApiKey // 🔥 Use dedicated budget API key
        );
        let enrichedBudgetResults = budgetResults;
        if (budgetResults.length < 2) {
          const fallbackBudget = `${query} SHEIN Target Walmart product page price`;
          console.log('⚙️ Budget fallback query:', fallbackBudget);
          const fallbackResults = await this.searchPerplexity(
            fallbackBudget,
            budgetDomains,
            6,
            this.budgetApiKey // 🔥 Use dedicated budget API key
          );
          enrichedBudgetResults.push(...fallbackResults);
        }
        allResults.push(
          ...enrichedBudgetResults.map((r) => ({
            ...r,
            priceCategory: 'cheap' as const,
          }))
        );
      } catch (error: any) {
        console.error(`⚠️ Budget brands search failed: ${error.message}`);
      }

      // Deduplicate URLs (same product might appear in multiple results)
      const uniqueUrls = new Map<string, PerplexityProductUrl>();
      for (const result of allResults) {
        const normalizedUrl = result.url.toLowerCase().split('?')[0]; // Remove query params
        if (!uniqueUrls.has(normalizedUrl)) {
          uniqueUrls.set(normalizedUrl, result);
        }
      }
      const deduplicatedResults = Array.from(uniqueUrls.values());

      // Count results by category
      const luxuryCount = deduplicatedResults.filter(
        (r) => r.priceCategory === 'luxury'
      ).length;
      const normalCount = deduplicatedResults.filter(
        (r) => r.priceCategory === 'normal'
      ).length;
      const cheapCount = deduplicatedResults.filter(
        (r) => r.priceCategory === 'cheap'
      ).length;

      console.log(
        `   → Deduplicated: ${allResults.length} → ${deduplicatedResults.length} unique URLs`
      );

      // Return URLs that passed all checks
      console.log(
        `   → Found ${deduplicatedResults.length} URLs: ${luxuryCount} luxury, ${normalCount} mid-range, ${cheapCount} budget`
      );

      const categorizedResults: PerplexityResponse = {
        luxury: deduplicatedResults.filter((r) => r.priceCategory === 'luxury'),
        normal: deduplicatedResults.filter((r) => r.priceCategory === 'normal'),
        cheap: deduplicatedResults.filter((r) => r.priceCategory === 'cheap'),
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
   * Search Perplexity Chat API (Sonar) for real product URLs
   * Uses return_images and search_domain_filter for e-commerce
   */
  private async searchPerplexity(
    query: string,
    domains: string[],
    maxResults: number = 10,
    apiKey?: string // 🔥 NEW: Optional API key parameter
  ): Promise<PerplexityProductUrl[]> {
    try {
      // Use provided API key or fall back to default
      const keyToUse = apiKey || this.apiKey;

      console.log(`🔍 Perplexity Sonar API: "${query}"`);
      console.log(`   🎯 Target domains: ${domains.join(', ')}`);
      console.log(`   🔑 Using API key: ${keyToUse.substring(0, 10)}...`);

      // Use Chat API (Sonar) with e-commerce optimizations
      const response = await axios.post<PerplexityChatResponse>(
        'https://api.perplexity.ai/chat/completions',
        {
          model: 'sonar', // Use sonar model (sonar-pro might not be available)
          messages: [
            {
              role: 'user',
              content: query,
            },
          ],
          return_images: true, // Get product images
          search_domain_filter: domains, // Target specific shopping sites
          max_tokens: 1000,
          temperature: 0.2, // Low temperature for consistent results
        },
        {
          headers: {
            Authorization: `Bearer ${keyToUse}`, // 🔥 Use dedicated API key
            'Content-Type': 'application/json',
          },
          timeout: 60000, // 25 seconds for complex searches
        }
      );

      if (
        !response.data ||
        !response.data.search_results ||
        response.data.search_results.length === 0
      ) {
        console.warn(`⚠️ Perplexity Sonar returned no search results`);
        return [];
      }

      console.log(
        `✅ Perplexity Sonar: Found ${response.data.search_results.length} real URLs from e-commerce sites`
      );

      // Extract URLs from search_results (structured data from Sonar)
      const searchResults = response.data.search_results;
      const responseContent = response.data.choices[0]?.message?.content || '';

      console.log(
        `📋 Sample results:\n${searchResults
          .slice(0, 3)
          .map((r) => `  - ${r.title}: ${r.url}`)
          .join('\n')}`
      );

      // Enhanced filtering with multiple validation layers
      const filteredResults = searchResults
        .filter((result) => {
          if (!result.url || !result.title) {
            console.log(`🚫 Filtered out: Missing URL or title`);
            return false;
          }
          return true;
        })
        .filter((result) => this.isProductUrl(result.url))
        .filter((result) => this.isValidProductTitle(result.title))
        .slice(0, maxResults * 2); // Get more to account for validation failures

      console.log(
        `✅ Perplexity: ${filteredResults.length} results passed initial filtering`
      );

      // Convert to product URLs with extracted brand and price info
      const productUrls: PerplexityProductUrl[] = filteredResults.map(
        (result) => {
          const productUrl: PerplexityProductUrl = {
            url: result.url,
            title: this.cleanProductTitle(result.title),
            brand: this.extractBrand(result.title),
            priceCategory: 'normal' as const, // Will be overridden by caller
            // Don't extract price from AI response (same for all products)
            // Price will be scraped individually from each product page
            snippet: result.title, // Use individual title as snippet
          };

          console.log(
            `✅ Perplexity: Valid product - ${productUrl.title} (${productUrl.brand})`
          );
          return productUrl;
        }
      );

      console.log(
        `✅ Perplexity: Filtered to ${productUrls.length} valid product URLs`
      );
      return productUrls;
    } catch (error: any) {
      console.error(`❌ Perplexity error:`, error.message);
      if (error.response?.data) {
        console.error(
          `   Error details:`,
          JSON.stringify(error.response.data, null, 2)
        );
      }
      if (error.response?.status) {
        console.error(`   Status code: ${error.response.status}`);
      }
      return [];
    }
  }

  /**
   * Check if URL is a product page (not blog/article/video) - Enhanced version
   */
  private isProductUrl(url: string): boolean {
    const urlLower = url.toLowerCase();

    console.log(`🔍 Checking URL: ${url}`);

    // ❌ Exclude non-shopping sites (expanded list)
    const excludePatterns = [
      // Video platforms
      'youtube.com',
      'youtu.be',
      'vimeo.com',
      'dailymotion.com',

      // Social media
      'pinterest.com',
      'instagram.com',
      'tiktok.com',
      'facebook.com',
      'twitter.com',
      'linkedin.com',
      'snapchat.com',

      // Blog/article platforms
      'blog',
      'article',
      'guide',
      'news',
      'post',
      'story',
      'wikipedia.org',
      'wiki',
      'reddit.com',
      'quora.com',
      'medium.com',

      // Magazine/news sites
      'cosmopolitan.com',
      'vogue.com',
      'whowhatwear.com',
      'harpersbazaar.com',
      'elle.com',
      'marieclaire.com',
      'instyle.com',
      'people.com',
      'buzzfeed.com',
      'huffpost.com',
      'cnn.com',
      'bbc.com',

      // Forum/discussion sites
      'stackoverflow.com',
      'stackexchange.com',
      'discord.com',

      // Blog paths
      '/blogs/',
      '/blog/',
      '/news/',
      '/articles/',
      '/guide/',
      '/posts/',
      '/stories/',
      '/reviews/',
      '/comparisons/',
      '/guides/',

      // Non-shopping content
      'about',
      'contact',
      'help',
      'support',
      'faq',
      'terms',
      'privacy',
      'careers',
      'jobs',
      'press',
      'media',
      'investor',
    ];

    for (const pattern of excludePatterns) {
      if (urlLower.includes(pattern)) {
        console.log(
          `🚫 Filtered out non-product URL: ${url} (contains: ${pattern})`
        );
        return false;
      }
    }

    // ✅ Prefer known shopping sites (expanded list)
    const shoppingSites = [
      // Luxury brands
      'gucci.com',
      'prada.com',
      'louisvuitton.com',
      'chanel.com',
      'dior.com',
      'versace.com',
      'balenciaga.com',
      'givenchy.com',
      'saintlaurent.com',
      'bottegaveneta.com',
      'fendi.com',
      'valentino.com',
      'burberry.com',

      // Department stores
      'farfetch.com',
      'nordstrom.com',
      'saksfifthavenue.com',
      'bloomingdales.com',
      'neimanmarcus.com',
      'bergdorfgoodman.com',
      'barneys.com',
      'selfridges.com',

      // Fast fashion
      'zara.com',
      'hm.com',
      'mango.com',
      'gap.com',
      'uniqlo.com',
      'forever21.com',
      'shein.com',
      'oldnavy.com',
      'asos.com',
      'boohoo.com',
      'nastygal.com',
      'urbanoutfitters.com',
      'anthropologie.com',

      // Marketplaces
      'amazon.com',
      'ebay.com',
      'etsy.com',
      'poshmark.com',
      'mercari.com',
      'depop.com',
      'vestiairecollective.com',
      'therealreal.com',

      // Specialty stores
      'schottnyc.com',
      'thejacketmaker.com',
      'wilsonsleather.com',
      'allsaints.com',
      'thursdayboots.com',
      'buffalojackson.com',
      'patagonia.com',
      'northface.com',
      'columbia.com',

      // Beauty/fashion
      'sephora.com',
      'ulta.com',
      'macys.com',
      'target.com',
      'walmart.com',
      'kohls.com',
      'tjmaxx.com',
      'marshalls.com',
    ];

    for (const site of shoppingSites) {
      if (urlLower.includes(site)) {
        // STRICT CHECK: Must have product indicators, not just be on a shopping site
        const requiredProductPatterns = [
          /-p-\d+/, // SHEIN style: -p-12345678
          /\/p\d+/, // Zara style: /p12345
          /productpage\.\d+/, // H&M style: productpage.1234567
          /\/products?\/\d+/, // Forever21: /products/12345
          /\/pr\/[^\/]+\/[^\/]+-p-\d+/, // Gucci: /pr/women/.../item-p-12345
          /\/prd\/\d+/, // ASOS: /prd/12345
          /\/ip\/[^\/]+\/\d{8,}/, // Walmart: /ip/product-name/123456789
          /\.html$/, // Must end in .html (likely a product page)
        ];

        const hasProductPattern = requiredProductPatterns.some((pattern) =>
          pattern.test(urlLower)
        );

        // Category page indicators - REJECT these even from approved sites
        const categoryIndicators = [
          '/woman-',
          '/man-',
          '/men-',
          '/women-',
          '/kids-', // Zara categories
          '/category/',
          '/collection/',
          '/catalog/',
          '/style/',
          '/sc-',
          '/brand/',
          '/trends/',
          '/shop/catalog/category', // Forever21 categories
          '/buy/',
          '/shop/', // Generic categories
          'category=',
          'collection=',
          'cat=',
          '-l1',
          '-l2', // Zara list pages like -l1193.html
          '/c/kp/', // Walmart keyword pages
          '/c/women/',
          '/c/men/', // Category paths
          '/browse/', // Browse pages
          'material=', // Filter parameters
          '/cat/', // ASOS category pages
          '/sale/', // Sale category pages
          '-cat-', // SHEIN: -p-12345-cat-1776 are category-tagged
          'Women-Jackets-p-', // SHEIN: Generic "Women Jackets" products
          'Men-S-Zipper-Leather-Jacket-p-', // SHEIN: Generic titles
        ];

        const categoryPatterns = [
          /-l\d+\.html/, // Zara category pages: -l1193.html
          /\/new\//, // New arrivals pages
          /\/search/, // Search pages
          /\/c\/kp\//, // Walmart keyword search
          /\/browse\//, // Browse/category pages
          /\/cat\/?$/, // Category endings
          /-cat-\d+/, // SHEIN: -p-12345-cat-1776.html
        ];

        const isCategoryPage =
          categoryIndicators.some((indicator) =>
            urlLower.includes(indicator)
          ) || categoryPatterns.some((pattern) => pattern.test(urlLower));

        // MUST have product pattern AND NOT be a category page
        if (!hasProductPattern || isCategoryPage) {
          console.log(`🚫 Filtered out category/listing page: ${url}`);
          return false;
        }

        console.log(
          `✅ Approved shopping site with product ID: ${url} (matches: ${site})`
        );
        return true;
      }
    }

    // ❌ Default: exclude if not explicitly recognized as shopping site with product ID
    console.log(
      `🚫 Filtered out unrecognized URL (not from approved shopping sites): ${url}`
    );
    return false;
  }

  /**
   * Extract brand name from text - Enhanced version
   */
  private extractBrand(text: string): string {
    const textLower = text.toLowerCase();

    // Comprehensive brand list with variations
    const brandMappings = [
      // Luxury brands
      { patterns: ['gucci'], brand: 'Gucci' },
      { patterns: ['prada'], brand: 'Prada' },
      {
        patterns: ['louis vuitton', 'louisvuitton', 'lv'],
        brand: 'Louis Vuitton',
      },
      { patterns: ['chanel'], brand: 'Chanel' },
      { patterns: ['dior'], brand: 'Dior' },
      { patterns: ['versace'], brand: 'Versace' },
      { patterns: ['balenciaga'], brand: 'Balenciaga' },
      { patterns: ['givenchy'], brand: 'Givenchy' },
      {
        patterns: ['saint laurent', 'saintlaurent', 'ysl'],
        brand: 'Saint Laurent',
      },
      {
        patterns: ['bottega veneta', 'bottegaveneta'],
        brand: 'Bottega Veneta',
      },
      { patterns: ['fendi'], brand: 'Fendi' },
      { patterns: ['valentino'], brand: 'Valentino' },
      { patterns: ['burberry'], brand: 'Burberry' },
      { patterns: ['hermes'], brand: 'Hermès' },
      { patterns: ['cartier'], brand: 'Cartier' },

      // Fast fashion
      { patterns: ['zara'], brand: 'Zara' },
      { patterns: ['h&m', 'hm', 'h and m'], brand: 'H&M' },
      { patterns: ['mango'], brand: 'Mango' },
      { patterns: ['gap'], brand: 'Gap' },
      { patterns: ['uniqlo'], brand: 'Uniqlo' },
      { patterns: ['forever 21', 'forever21'], brand: 'Forever 21' },
      { patterns: ['shein'], brand: 'SHEIN' },
      { patterns: ['old navy', 'oldnavy'], brand: 'Old Navy' },
      { patterns: ['primark'], brand: 'Primark' },
      { patterns: ['asos'], brand: 'ASOS' },
      { patterns: ['boohoo'], brand: 'Boohoo' },
      { patterns: ['nasty gal', 'nastygal'], brand: 'Nasty Gal' },
      {
        patterns: ['urban outfitters', 'urbanoutfitters'],
        brand: 'Urban Outfitters',
      },
      { patterns: ['anthropologie'], brand: 'Anthropologie' },

      // Department stores
      { patterns: ['nordstrom'], brand: 'Nordstrom' },
      {
        patterns: ['saks fifth avenue', 'saksfifthavenue', 'saks'],
        brand: 'Saks Fifth Avenue',
      },
      { patterns: ['bloomingdales', 'bloomingdale'], brand: "Bloomingdale's" },
      { patterns: ['neiman marcus', 'neimanmarcus'], brand: 'Neiman Marcus' },
      {
        patterns: ['bergdorf goodman', 'bergdorfgoodman'],
        brand: 'Bergdorf Goodman',
      },
      { patterns: ['barneys'], brand: 'Barneys' },
      { patterns: ['selfridges'], brand: 'Selfridges' },
      { patterns: ['farfetch'], brand: 'Farfetch' },

      // Marketplaces
      { patterns: ['amazon'], brand: 'Amazon' },
      { patterns: ['ebay'], brand: 'eBay' },
      { patterns: ['etsy'], brand: 'Etsy' },
      { patterns: ['poshmark'], brand: 'Poshmark' },
      { patterns: ['mercari'], brand: 'Mercari' },
      { patterns: ['depop'], brand: 'Depop' },
      {
        patterns: ['vestiaire collective', 'vestiairecollective'],
        brand: 'Vestiaire Collective',
      },
      { patterns: ['the real real', 'therealreal'], brand: 'The RealReal' },

      // Specialty stores
      { patterns: ['schott'], brand: 'Schott NYC' },
      { patterns: ['all saints', 'allsaints'], brand: 'AllSaints' },
      {
        patterns: ['thursday boots', 'thursdayboots'],
        brand: 'Thursday Boots',
      },
      {
        patterns: ['buffalo jackson', 'buffalojackson'],
        brand: 'Buffalo Jackson',
      },
      { patterns: ['patagonia'], brand: 'Patagonia' },
      { patterns: ['north face', 'northface'], brand: 'The North Face' },
      { patterns: ['columbia'], brand: 'Columbia' },

      // Beauty/fashion
      { patterns: ['sephora'], brand: 'Sephora' },
      { patterns: ['ulta'], brand: 'Ulta' },
      { patterns: ['macys', 'macy'], brand: "Macy's" },
      { patterns: ['target'], brand: 'Target' },
      { patterns: ['walmart'], brand: 'Walmart' },
      { patterns: ['kohls', 'kohl'], brand: "Kohl's" },
      { patterns: ['tj maxx', 'tjmaxx'], brand: 'TJ Maxx' },
      { patterns: ['marshalls'], brand: 'Marshalls' },
    ];

    // Check for brand matches
    for (const mapping of brandMappings) {
      for (const pattern of mapping.patterns) {
        if (textLower.includes(pattern)) {
          console.log(
            `🏷️ Detected brand: ${mapping.brand} (matched: ${pattern})`
          );
          return mapping.brand;
        }
      }
    }

    // Try to extract brand from common patterns
    const brandPatterns = [
      /by\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /brand:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /from\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(jacket|shirt|dress|shoes|bag)/i,
    ];

    for (const pattern of brandPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const brand = match[1].trim();
        if (brand.length > 2 && brand.length < 30) {
          console.log(`🏷️ Extracted brand: ${brand}`);
          return brand;
        }
      }
    }

    console.log(`❓ Unknown brand for text: "${text.substring(0, 100)}..."`);
    return 'Unknown';
  }

  /**
   * Estimate price from snippet text - Enhanced version
   */
  private estimatePrice(text: string): number | undefined {
    // Multiple price patterns to catch different formats
    const pricePatterns = [
      /\$(\d+(?:,\d{3})*(?:\.\d{2})?)/, // $1,234.56
      /USD\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i, // USD 1234.56
      /(\d+(?:,\d{3})*(?:\.\d{2})?)\s*dollars?/i, // 1234.56 dollars
      /price[:\s]*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/i, // price: $1234.56
      /cost[:\s]*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/i, // cost: $1234.56
      /from\s*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/i, // from $1234.56
      /starting\s*at\s*\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/i, // starting at $1234.56
    ];

    for (const pattern of pricePatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const price = parseFloat(match[1].replace(/,/g, ''));
        // Reasonable price range for fashion items
        if (price >= 5 && price <= 50000) {
          console.log(
            `💰 Extracted price: $${price} from "${text.substring(0, 50)}..."`
          );
          return price;
        }
      }
    }

    // Look for price ranges
    const rangePattern =
      /\$(\d+(?:,\d{3})*(?:\.\d{2})?)\s*-\s*\$(\d+(?:,\d{3})*(?:\.\d{2})?)/;
    const rangeMatch = text.match(rangePattern);
    if (rangeMatch) {
      const minPrice = parseFloat(rangeMatch[1].replace(/,/g, ''));
      const maxPrice = parseFloat(rangeMatch[2].replace(/,/g, ''));
      const avgPrice = (minPrice + maxPrice) / 2;
      if (avgPrice >= 5 && avgPrice <= 50000) {
        console.log(
          `💰 Extracted price range: $${minPrice}-$${maxPrice} (avg: $${avgPrice})`
        );
        return Math.round(avgPrice);
      }
    }

    console.log(`❓ No valid price found in: "${text.substring(0, 100)}..."`);
    return undefined;
  }

  /**
   * Validate if a title looks like a real product title
   */
  private isValidProductTitle(title: string): boolean {
    if (!title || title.trim().length < 3) {
      console.log(`🚫 Filtered out: Title too short`);
      return false;
    }

    const titleLower = title.toLowerCase();

    // Only exclude obvious article/blog titles with strong indicators
    const strongArticlePatterns = [
      /^(best|top)\s+\d+/i, // "Best 10", "Top 5"
      /how\s+to/i,
      /complete\s+guide/i,
      /ultimate\s+guide/i,
      /comprehensive\s+list/i,
      /everything\s+you\s+need/i,
      /brands?\s+worth/i,
      /\d+\s+brands?/i, // "10 brands", "5 brands"
    ];

    // Check for strong article indicators
    for (const pattern of strongArticlePatterns) {
      if (pattern.test(title)) {
        console.log(`🚫 Filtered out article title: "${title}"`);
        return false;
      }
    }

    // Accept all other titles (including generic ones like "Product 1")
    // The URL validation is more important than title validation
    return true;
  }

  /**
   * Check if snippet contains product indicators
   */
  private hasProductIndicators(snippet: string): boolean {
    const snippetLower = snippet.toLowerCase();

    const productIndicators = [
      'price',
      'buy',
      'shop',
      'purchase',
      'order',
      'add to cart',
      'size',
      'color',
      'material',
      'shipping',
      'delivery',
      'in stock',
      'available',
      'sale',
      'discount',
      'off',
      'reviews',
      'rating',
      'stars',
      'customers',
      'buyers',
    ];

    const indicatorCount = productIndicators.filter((indicator) =>
      snippetLower.includes(indicator)
    ).length;

    // Must have at least 2 product indicators
    return indicatorCount >= 2;
  }

  /**
   * Clean and normalize product titles
   */
  private cleanProductTitle(title: string): string {
    return title
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\w\s\-&]/g, '') // Remove special characters except & and -
      .trim()
      .substring(0, 100); // Limit length
  }

  /**
   * Validate that URLs are accessible and return working product pages
   */
  private async validateUrls(results: any[]): Promise<PerplexityProductUrl[]> {
    const validatedResults: PerplexityProductUrl[] = [];

    // Test URLs in parallel with timeout
    const validationPromises = results.map(async (result: any) => {
      try {
        console.log(`🔍 Testing URL accessibility: ${result.url}`);

        const response = await axios.head(result.url, {
          timeout: 5000, // 5 second timeout
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          },
          maxRedirects: 3,
        });

        // Check if URL returns a successful response
        if (response.status >= 200 && response.status < 400) {
          const productUrl: PerplexityProductUrl = {
            url: result.url,
            title: this.cleanProductTitle(result.title),
            brand: this.extractBrand(result.title || result.snippet || ''),
            priceCategory: 'normal' as const,
            estimatedPrice: this.estimatePrice(result.snippet || ''),
          };

          console.log(`✅ URL validated: ${result.url} (${response.status})`);
          return productUrl;
        } else {
          console.log(
            `❌ URL failed validation: ${result.url} (${response.status})`
          );
          return null;
        }
      } catch (error: any) {
        console.log(
          `❌ URL validation failed: ${result.url} (${error.message})`
        );
        return null;
      }
    });

    const validationResults = await Promise.all(validationPromises);

    // Filter out null results (failed validations)
    for (const result of validationResults) {
      if (result) {
        validatedResults.push(result);
      }
    }

    console.log(
      `✅ URL validation: ${validatedResults.length}/${results.length} URLs are accessible`
    );
    return validatedResults;
  }
}
