import { BaseApiIntegration } from './base';
import { AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/product';
import axios from 'axios';
import OpenAI from 'openai';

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
  private openai: OpenAI;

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

    // Initialize OpenAI client for query refinement (after super call)
    const openaiKey = process.env.OPENAI_API_KEY || '';
    if (!openaiKey) {
      console.warn(
        '⚠️ OPENAI_API_KEY not found. Query refinement will be skipped.'
      );
    }
    this.openai = new OpenAI({ apiKey: openaiKey });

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
   *
   * 🔄 OPENAI + PERPLEXITY PIPELINE:
   * 1. 🤖 OpenAI refines user query → precise Perplexity prompt (individual product pages with IDs)
   * 2. 🔍 Perplexity searches with refined prompt → collects product URLs
   * 3. 🧹 URL filtering → removes category/listing pages (only keeps product pages with IDs)
   * 4. 🐝 ScrapingBee extracts data → only fashion-related products returned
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

      console.log(`\n🔮 OPENAI + PERPLEXITY PIPELINE: Starting search...`);

      // Use Perplexity Search API to get product URLs
      // Strategy: Search for each brand individually with product-specific terms
      const allResults: PerplexityProductUrl[] = [];

      // 🔥 NEW STRATEGY: 10 different luxury brands, 1 product per brand
      const luxuryBrands = [
        { name: 'Gucci', domain: 'gucci.com' },
        { name: 'Prada', domain: 'prada.com' },
        { name: 'Louis Vuitton', domain: 'louisvuitton.com' },
        { name: 'Chanel', domain: 'chanel.com' },
        { name: 'Dior', domain: 'dior.com' },
        { name: 'Saint Laurent', domain: 'ysl.com' },
        { name: 'Balenciaga', domain: 'balenciaga.com' },
        { name: 'Versace', domain: 'versace.com' },
        { name: 'Givenchy', domain: 'givenchy.com' },
        { name: 'Burberry', domain: 'burberry.com' },
      ];

      console.log('💎 Searching 10 luxury brands (1 product per brand)...');
      for (const brand of luxuryBrands) {
        try {
          // 🤖 STEP 1: Use OpenAI to refine the query
          const refinedQuery = await this.refineQueryWithOpenAI(
            query,
            brand.name,
            brand.domain,
            'luxury'
          );

          // 🔍 STEP 2: Search Perplexity with the refined query
          const brandResults = await this.searchPerplexity(
            refinedQuery,
            [brand.domain],
            2, // Get 2, take best 1
            this.luxuryApiKey
          );

          if (brandResults.length > 0) {
            // Take only the first (best) result from this brand
            allResults.push({
              ...brandResults[0],
              priceCategory: 'luxury' as const,
              brand: brand.name,
            });
            console.log(`   ✓ ${brand.name}: Found product`);
          } else {
            console.log(`   ✗ ${brand.name}: No products found`);
          }
        } catch (error: any) {
          console.error(`   ✗ ${brand.name} search failed: ${error.message}`);
        }
      }

      // 🔥 NEW STRATEGY: 10 different mid-range brands, 1 product per brand
      const midRangeBrands = [
        { name: 'Zara', domain: 'zara.com' },
        { name: 'H&M', domain: 'hm.com' },
        { name: 'ASOS', domain: 'asos.com' },
        { name: 'Mango', domain: 'mango.com' },
        { name: 'Urban Outfitters', domain: 'urbanoutfitters.com' },
        { name: 'COS', domain: 'cosstores.com' },
        { name: 'Massimo Dutti', domain: 'massimodutti.com' },
        { name: 'AllSaints', domain: 'allsaints.com' },
        { name: '& Other Stories', domain: 'stories.com' },
        { name: 'Reiss', domain: 'reiss.com' },
      ];

      console.log('👔 Searching 10 mid-range brands (1 product per brand)...');
      for (const brand of midRangeBrands) {
        try {
          // 🤖 STEP 1: Use OpenAI to refine the query
          const refinedQuery = await this.refineQueryWithOpenAI(
            query,
            brand.name,
            brand.domain,
            'mid-range'
          );

          // 🔍 STEP 2: Search Perplexity with the refined query
          const brandResults = await this.searchPerplexity(
            refinedQuery,
            [brand.domain],
            2, // Get 2, take best 1
            this.midRangeApiKey
          );

          if (brandResults.length > 0) {
            // Take only the first (best) result from this brand
            allResults.push({
              ...brandResults[0],
              priceCategory: 'normal' as const,
              brand: brand.name,
            });
            console.log(`   ✓ ${brand.name}: Found product`);
          } else {
            console.log(`   ✗ ${brand.name}: No products found`);
          }
        } catch (error: any) {
          console.error(`   ✗ ${brand.name} search failed: ${error.message}`);
        }
      }

      // 🔥 NEW STRATEGY: 10 different budget brands, 1 product per brand
      const budgetBrands = [
        { name: 'SHEIN', domain: 'shein.com' },
        { name: 'Forever 21', domain: 'forever21.com' },
        { name: 'Boohoo', domain: 'boohoo.com' },
        { name: 'Target', domain: 'target.com' },
        { name: 'Walmart', domain: 'walmart.com' },
        { name: 'Old Navy', domain: 'oldnavy.com' },
        { name: 'Gap', domain: 'gap.com' },
        { name: 'Uniqlo', domain: 'uniqlo.com' },
        { name: 'PrettyLittleThing', domain: 'prettylittlething.com' },
        { name: 'Missguided', domain: 'missguided.com' },
      ];

      console.log('💰 Searching 10 budget brands (1 product per brand)...');
      for (const brand of budgetBrands) {
        try {
          // 🤖 STEP 1: Use OpenAI to refine the query
          const refinedQuery = await this.refineQueryWithOpenAI(
            query,
            brand.name,
            brand.domain,
            'budget'
          );

          // 🔍 STEP 2: Search Perplexity with the refined query
          const brandResults = await this.searchPerplexity(
            refinedQuery,
            [brand.domain],
            2, // Get 2, take best 1
            this.budgetApiKey
          );

          if (brandResults.length > 0) {
            // Take only the first (best) result from this brand
            allResults.push({
              ...brandResults[0],
              priceCategory: 'cheap' as const,
              brand: brand.name,
            });
            console.log(`   ✓ ${brand.name}: Found product`);
          } else {
            console.log(`   ✗ ${brand.name}: No products found`);
          }
        } catch (error: any) {
          console.error(`   ✗ ${brand.name} search failed: ${error.message}`);
        }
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

      // 🔥 NEW: Ensure exactly 10 products per category (or as many as found)
      const luxuryProducts = deduplicatedResults
        .filter((r) => r.priceCategory === 'luxury')
        .slice(0, 10); // Take top 10

      const normalProducts = deduplicatedResults
        .filter((r) => r.priceCategory === 'normal')
        .slice(0, 10); // Take top 10

      const cheapProducts = deduplicatedResults
        .filter((r) => r.priceCategory === 'cheap')
        .slice(0, 10); // Take top 10

      console.log(
        `   → Deduplicated: ${allResults.length} → ${deduplicatedResults.length} unique URLs`
      );

      console.log(
        `   → Final: ${luxuryProducts.length} luxury, ${normalProducts.length} mid-range, ${cheapProducts.length} budget (max 10 each)`
      );

      const categorizedResults: PerplexityResponse = {
        luxury: luxuryProducts,
        normal: normalProducts,
        cheap: cheapProducts,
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
   * 🤖 STEP 1: Use OpenAI to refine the user's query into a precise Perplexity prompt
   * This ensures we get individual product pages, not category pages
   */
  private async refineQueryWithOpenAI(
    userQuery: string,
    brandName: string,
    brandDomain: string,
    priceCategory: 'luxury' | 'mid-range' | 'budget'
  ): Promise<string> {
    try {
      if (!process.env.OPENAI_API_KEY) {
        // Fallback to manual refinement if OpenAI is not available
        return `Find ONE specific ${userQuery} product page from ${brandName} official website that I can buy right now. Must be an individual product with product ID in URL (like /prd/12345 or /p-12345 or .html), NOT a category page. Include exact model name and price.`;
      }

      console.log(`🤖 Using OpenAI to refine query for ${brandName}...`);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are an expert at crafting precise search queries for the Perplexity API to find fashion products.

Your goal: Transform a user's query into a highly specific prompt that will return individual product detail pages, NOT category/listing pages.

CRITICAL REQUIREMENTS:
1. Request EXACTLY 1 individual product detail page
2. Specify that URLs must contain product identifiers like:
   - /prd/12345
   - /product/name-12345
   - /p-12345 or /p12345
   - -p-12345
   - /item/12345
   - .html (product pages)
   - _12345 (Mango style)
   - /style/abc123 (Reiss style)
3. Explicitly exclude category pages, collection pages, listing pages
4. Request the exact product name, model number, and price
5. Specify to search only on the brand's official website domain
6. Make it clear you want a buyable product available RIGHT NOW

OUTPUT: Return ONLY the refined search query as plain text, no explanations.`,
          },
          {
            role: 'user',
            content: `User query: "${userQuery}"
Brand: ${brandName}
Domain: ${brandDomain}
Price category: ${priceCategory}

Refine this into a precise Perplexity search query that will return 1 individual product detail page (not a category page) from ${brandName}.`,
          },
        ],
        temperature: 0.3,
        max_tokens: 150,
      });

      const refinedQuery = response.choices[0]?.message?.content?.trim();

      if (refinedQuery) {
        console.log(`   ✨ Refined: "${refinedQuery.substring(0, 100)}..."`);
        return refinedQuery;
      }

      // Fallback if OpenAI doesn't return anything
      return `Find ONE specific ${userQuery} product page from ${brandName} official website that I can buy right now. Must be an individual product with product ID in URL (like /prd/12345 or /p-12345 or .html), NOT a category page. Include exact model name and price.`;
    } catch (error: any) {
      console.warn(
        `⚠️ OpenAI refinement failed for ${brandName}: ${error.message}`
      );
      // Fallback to manual refinement
      return `Find ONE specific ${userQuery} product page from ${brandName} official website that I can buy right now. Must be an individual product with product ID in URL (like /prd/12345 or /p-12345 or .html), NOT a category page. Include exact model name and price.`;
    }
  }

  /**
   * 🔍 STEP 2: Search Perplexity Chat API (Sonar) for real product URLs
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
      'ysl.com',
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

      // Fast fashion & Contemporary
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
      'cosstores.com', // 🔥 ADDED: COS
      'massimodutti.com', // 🔥 ADDED: Massimo Dutti
      'allsaints.com',
      'stories.com', // 🔥 ADDED: & Other Stories
      'reiss.com', // 🔥 ADDED: Reiss
      'prettylittlething.com', // 🔥 ADDED: PrettyLittleThing
      'missguided.com', // 🔥 ADDED: Missguided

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
        // First check for OBVIOUS category pages that should be rejected
        // NOTE: Only reject clear category/listing pages, not product pages with category in path
        const categoryIndicators = [
          '/c/women/',
          '/c/men/', // Category paths (Target/Walmart style)
          '/category/',
          '/categories/',
          '/collections/',
          '/c/kp/', // Walmart keyword pages
          '/browse/category',
          '/browse/women',
          '/browse/men',
          '/new-arrivals',
          '/best-sellers',
          'shop-by',
        ];

        const categoryPatterns = [
          /-l\d+\.html$/, // Zara category pages: -l1193.html (NO product ID, just category)
          /\/search\?/, // Search pages with query parameters
          /\/s\/[^\/]+$/, // Target/Walmart search: /s/leather-jacket
          /\/c\/[^\/]+\/-\/N-/, // Target category with filter
          /\/cat\/?$/i, // ASOS category ending: /cat/
          /-cat-\d+\.html/, // SHEIN: -p-12345-cat-1776.html (has category tag)
          /\/browse\/[^\/]+$/, // Generic browse ending
          /\/(jackets|coats|leather|clothing|apparel|outerwear|sale)\.html$/i, // Generic category endpoints ending in .html
          /\/shop\/(all|men|women|kids|catalog|category)\/?$/i, // Generic shop endpoints
          /\?page=\d+/, // Pagination pages
          /material=/i, // Filter parameters like ?material=Leather
          /color=/i, // Filter parameters like ?color=black
          /\/collections\//i, // Collections pages
          /\/(men|women|kids)-[a-z]+\/?$/i, // Zara style category: /men-jackets or /women-coats
        ];

        const isCategoryPage =
          categoryIndicators.some((indicator) =>
            urlLower.includes(indicator)
          ) || categoryPatterns.some((pattern) => pattern.test(urlLower));

        if (isCategoryPage) {
          console.log(`🚫 Filtered out category/listing page: ${url}`);
          return false;
        }

        // ✅ RELAXED: Check for product indicators (more flexible)
        const productIndicators = [
          /-p-\d+/, // SHEIN style: -p-12345678
          /\/p\d{5,}/, // Zara style: /p05388420
          /-p\d{8,}/, // Zara alternative: -p05388420
          /productpage\.\d+/, // H&M style: productpage.0316657015
          /\/products?\/[^\/]+\d/, // Generic: /product/name123 or /products/E453679
          /\/pr\/[^\/]+\//, // Gucci: /pr/women/...
          /\/prd\/\d+/, // ASOS: /prd/14583925
          /\/ip\/[^\/]+\/\d{7,}/, // Walmart: /ip/product-name/123456789
          /\/item\/\d+/, // Generic: /item/12345
          /_\d{8,}/, // Mango: vintage-leather-effect-jacket_67054790
          /\.html/, // Ends in .html (likely a product page)
          /\/en_[a-z]{2,3}\/[^\/]+\d{10}/, // COS, Stories: /en_eur/product.name.1210293001.html
          /\/style\/[a-z0-9]{6,}\/[a-z0-9]{5,}/, // Reiss: /style/su328045/a75219
          /\/shop\/[^\/]+-jacket\d+/, // Urban Outfitters: /shop/vintage-leather-jacket4
          /-[a-z]\d{8}/, // Zara product codes: -p05388420
          /\/[a-z]-\d{5,}/, // Various: /p-12345
          /\/[a-z]{1,2}\d{6}[a-z]{2}-\d{3,}/, // AllSaints: /M018LB-839.html
          /\/[a-z0-9]+-jacket\/[a-z0-9-]+\.html/, // ASOS: /reclaimed-vintage-leather-biker-jacket-in-black/prd/14583925
        ];

        const hasProductIndicator = productIndicators.some((pattern) =>
          pattern.test(urlLower)
        );

        // ⚠️ If URL is from a trusted site but has no clear product indicator,
        // be conservative and reject it (likely a category page)
        if (!hasProductIndicator) {
          console.log(
            `🚫 Filtered out: No product ID found in URL from ${site}`
          );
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
