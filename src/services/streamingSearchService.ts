import { ProductService } from './productService';
import { Product, SearchParams } from '@/types/product';
import { ScrapingBeeIntegration } from './integrations/scrapingbee';
import { PoshmarkApiIntegration } from './integrations/poshmark';
import { FarfetchApiIntegration } from './integrations/farfetch';
import { EtsyApiIntegration } from './integrations/etsy';
import { RealtimeSearchIntegration } from './integrations/realtimeSearch';
import { BraveSearchIntegration } from './integrations/brave';

export interface StreamingSearchResult {
  type:
    | 'start'
    | 'fashion_detection'
    | 'api_progress'
    | 'products'
    | 'scraping_progress'
    | 'complete'
    | 'error';
  message?: string;
  isFashion?: boolean;
  source?: string;
  products?: Product[];
  count?: number;
  batch?: number;
  totalBatches?: number;
  totalProducts?: number;
  error?: string;
}

export class StreamingSearchService {
  private productService: ProductService;
  private scrapingbee: ScrapingBeeIntegration;
  private poshmark: PoshmarkApiIntegration;
  private farfetch: FarfetchApiIntegration;
  private etsy: EtsyApiIntegration;
  private realtimeSearch: RealtimeSearchIntegration;
  private brave: BraveSearchIntegration;

  constructor() {
    this.productService = new ProductService();
    this.scrapingbee = new ScrapingBeeIntegration();
    this.poshmark = new PoshmarkApiIntegration();
    this.farfetch = new FarfetchApiIntegration();
    this.etsy = new EtsyApiIntegration();
    this.realtimeSearch = new RealtimeSearchIntegration();
    this.brave = new BraveSearchIntegration();
  }

  /**
   * Main streaming search method
   */
  async *streamSearch(
    params: SearchParams
  ): AsyncGenerator<StreamingSearchResult, void, unknown> {
    try {
      // Step 1: Start search
      yield {
        type: 'start',
        message: 'Starting intelligent product search...',
      };

      // STEP 2: HIT REAL-TIME SEARCH API FIRST - HIGHEST PRIORITY
      yield {
        type: 'api_progress',
        message: 'Searching real-time sources...',
        source: 'realtime-search',
      };

      const realtimeResult = await this.realtimeSearch.searchProducts(
        params.query,
        { limit: 100 }
      );

      console.log(
        `🔍 Real-Time Search Result: success=${realtimeResult.success}, dataLength=${realtimeResult.data?.length || 0}`
      );

      // Show Real-Time Search results IMMEDIATELY (highest priority)
      if (realtimeResult.success && realtimeResult.data) {
        const convertedProducts = realtimeResult.data.map((product: any) =>
          this.realtimeSearch.convertToStandardProduct(product)
        );
        const normalizedProducts = this.productService.normalizeProducts(
          convertedProducts,
          'realtime-search'
        );
        console.log(
          `🔍 Real-Time Search Normalized: ${normalizedProducts.length} products`
        );
        yield {
          type: 'products',
          source: 'realtime-search',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        console.log(
          `❌ Real-Time Search failed: ${realtimeResult.error || 'Unknown error'}`
        );
      }

      // Step 3: Detect if query is fashion-related
      const fashionDetection =
        await this.productService.openai.detectFashionQuery(params.query);
      const isFashion = fashionDetection.success
        ? fashionDetection.data
        : false;

      yield {
        type: 'fashion_detection',
        message: `Query analysis: ${isFashion ? 'Fashion-related' : 'Non-fashion'} query`,
        isFashion,
      };

      if (isFashion) {
        yield* this.streamFashionSearch(params);
      } else {
        yield* this.streamGeneralSearch(params);
      }
    } catch (error) {
      yield {
        type: 'error',
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  /**
   * Stream fashion search with immediate product display and batched ScrapingBee processing
   */
  private async *streamFashionSearch(
    params: SearchParams
  ): AsyncGenerator<StreamingSearchResult, void, unknown> {
    const allProducts: Product[] = [];
    const limit = Math.min(params.limit || 50, 50);

    try {
      // Step 1: Secondary APIs (Amazon, eBay) - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Amazon and eBay...',
        source: 'instant_apis',
      };

      const [rainforestResult, ebayResult] = await Promise.allSettled([
        this.productService.rainforest.searchProducts(params.query, 10),
        this.productService.ebay.searchProducts(params.query, 10),
      ]);

      // Show Amazon results immediately
      if (
        rainforestResult.status === 'fulfilled' &&
        rainforestResult.value.success &&
        rainforestResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          rainforestResult.value.data,
          'rainforest'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'rainforest',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Show eBay results immediately
      if (
        ebayResult.status === 'fulfilled' &&
        ebayResult.value.success &&
        ebayResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          ebayResult.value.data,
          'ebay'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'ebay',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Step 2: Get SerpAPI results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Google Shopping...',
        source: 'serpapi',
      };

      const serpapiResult = await this.productService.serpapi.searchProducts(
        params.query,
        Math.min(limit, 60),
        this.productService.openai
      );

      console.log(
        `🔍 SerpAPI Result: success=${serpapiResult.success}, dataLength=${serpapiResult.data?.length || 0}`
      );

      if (serpapiResult.success && serpapiResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          serpapiResult.data,
          'serpapi'
        );
        console.log(
          `🔍 SerpAPI Normalized: ${normalizedProducts.length} products`
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'serpapi',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        console.log(
          `❌ SerpAPI failed: ${serpapiResult.error || 'Unknown error'}`
        );
      }

      // Step 3: Get Etsy results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Etsy...',
        source: 'etsy',
      };

      const etsyResult = await this.etsy.searchProducts(
        params.query,
        Math.min(limit, 15)
      );

      if (etsyResult.success && etsyResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          etsyResult.data,
          'etsy'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'etsy',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Step 3.5: Get Brave Search results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Brave for additional products...',
        source: 'brave',
      };

      const braveResult = await this.brave.searchWithBrandTargeting(
        params.query,
        20
      );

      if (braveResult.success && braveResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          braveResult.data,
          'brave'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'brave',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Step 4: Get products directly from Poshmark and Farfetch APIs
      yield {
        type: 'api_progress',
        message: 'Searching fashion sources...',
        source: 'fashion_apis',
      };

      const [poshmarkResult, farfetchResult] = await Promise.allSettled([
        this.poshmark.searchProducts(params.query, Math.min(limit, 15)),
        this.farfetch.searchProducts(params.query, Math.min(limit, 15)),
      ]);

      // Process Poshmark results
      if (
        poshmarkResult.status === 'fulfilled' &&
        poshmarkResult.value.success &&
        poshmarkResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          poshmarkResult.value.data,
          'poshmark'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'poshmark',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        console.log(
          `❌ Poshmark: ${poshmarkResult.status === 'rejected' ? poshmarkResult.reason : poshmarkResult.value?.error}`
        );
      }

      // Process Farfetch results
      if (
        farfetchResult.status === 'fulfilled' &&
        farfetchResult.value.success &&
        farfetchResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          farfetchResult.value.data,
          'farfetch'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'farfetch',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        console.log(
          `❌ Farfetch: ${farfetchResult.status === 'rejected' ? farfetchResult.reason : farfetchResult.value?.error}`
        );
      }

      // Step 4: Complete
      yield {
        type: 'complete',
        message: 'Fashion search completed',
        totalProducts: allProducts.length,
      };
    } catch (error) {
      yield {
        type: 'error',
        error: `Fashion search error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Stream general search (non-fashion) with immediate product display
   */
  private async *streamGeneralSearch(
    params: SearchParams
  ): AsyncGenerator<StreamingSearchResult, void, unknown> {
    const allProducts: Product[] = [];
    const limit = Math.min(params.limit || 50, 50);

    try {
      // Step 1: Secondary APIs (Amazon, eBay) - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Amazon and eBay...',
        source: 'instant_apis',
      };

      const [rainforestResult, ebayResult] = await Promise.allSettled([
        this.productService.rainforest.searchProducts(
          params.query,
          Math.min(limit, 15)
        ),
        this.productService.ebay.searchProducts(
          params.query,
          Math.min(limit, 15)
        ),
      ]);

      // Show Amazon results immediately
      if (
        rainforestResult.status === 'fulfilled' &&
        rainforestResult.value.success &&
        rainforestResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          rainforestResult.value.data,
          'rainforest'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'rainforest',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Show eBay results immediately
      if (
        ebayResult.status === 'fulfilled' &&
        ebayResult.value.success &&
        ebayResult.value.data
      ) {
        const normalizedProducts = this.productService.normalizeProducts(
          ebayResult.value.data,
          'ebay'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'ebay',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      }

      // Step 2: Get SerpAPI results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Google Shopping...',
        source: 'serpapi',
      };

      const serpapiResult = await this.productService.serpapi.searchProducts(
        params.query,
        Math.min(limit, 60),
        this.productService.openai
      );

      console.log(
        `🔍 SerpAPI Result: success=${serpapiResult.success}, dataLength=${serpapiResult.data?.length || 0}`
      );

      if (serpapiResult.success && serpapiResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          serpapiResult.data,
          'serpapi'
        );
        console.log(
          `🔍 SerpAPI Normalized: ${normalizedProducts.length} products`
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'serpapi',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        console.log(
          `❌ SerpAPI failed: ${serpapiResult.error || 'Unknown error'}`
        );
      }

      // Step 3: Get Etsy results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Etsy...',
        source: 'etsy',
      };

      const etsyResult = await this.etsy.searchProducts(
        params.query,
        Math.min(limit, 15)
      );

      if (etsyResult.success && etsyResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          etsyResult.data,
          'etsy'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'etsy',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        yield {
          type: 'error',
          source: 'etsy',
          error: etsyResult.error || 'Etsy API call failed',
        };
      }

      // Step 4: Get Target results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Target...',
        source: 'target',
      };

      const targetResult = await this.productService.target.searchProducts(
        params.query,
        Math.min(limit, 15)
      );

      if (targetResult.success && targetResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          targetResult.data,
          'target'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'target',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        yield {
          type: 'error',
          source: 'target',
          error: targetResult.error || 'Target API call failed',
        };
      }

      // Step 5: Get Brave Search results - show immediately
      yield {
        type: 'api_progress',
        message: 'Searching Brave for additional products...',
        source: 'brave',
      };

      const braveResult = await this.brave.searchProducts(params.query, 20);

      if (braveResult.success && braveResult.data) {
        const normalizedProducts = this.productService.normalizeProducts(
          braveResult.data,
          'brave'
        );
        allProducts.push(...normalizedProducts);
        yield {
          type: 'products',
          source: 'brave',
          products: normalizedProducts,
          count: normalizedProducts.length,
        };
      } else {
        yield {
          type: 'error',
          source: 'brave',
          error: braveResult.error || 'Brave API call failed',
        };
      }

      yield {
        type: 'complete',
        message: 'General search completed',
        totalProducts: allProducts.length,
      };
    } catch (error) {
      yield {
        type: 'error',
        error: `General search error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }
}
