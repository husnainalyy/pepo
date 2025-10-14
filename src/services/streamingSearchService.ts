import { ProductService } from './productService';
import { Product, SearchParams } from '@/types/product';
import { RealtimeSearchIntegration } from './integrations/realtimeSearch';
import { PromptOptimizationService } from './promptOptimizationService';

export interface StreamingSearchResult {
  type: 'start' | 'api_progress' | 'products' | 'complete' | 'error';
  message?: string;
  source?: string;
  products?: Product[];
  count?: number;
  error?: string;
}

export class StreamingSearchService {
  private productService: ProductService;
  private realtimeSearch: RealtimeSearchIntegration;
  private promptOptimizer: PromptOptimizationService;

  constructor() {
    this.productService = new ProductService();
    this.realtimeSearch = new RealtimeSearchIntegration();
    this.promptOptimizer = new PromptOptimizationService();
  }

  /**
   * Optimized streaming search with pagination - Shows 30 products immediately, fetches more in background
   */
  async *streamSearchOptimized(
    params: SearchParams,
    deepSearch: boolean = false
  ): AsyncGenerator<StreamingSearchResult, void, unknown> {
    try {
      // Step 1: Start search
      yield {
        type: 'start',
        message: 'Starting optimized product search...',
      };

      // STEP 2: GET FIRST 30 PRODUCTS IMMEDIATELY
      yield {
        type: 'api_progress',
        message: 'Fetching first 30 products...',
        source: 'realtime-search',
      };

      const firstPageResult = await this.realtimeSearch.searchProductsPaginated(
        params.query,
        { limit: 30, page: 1 }
      );

      if (firstPageResult.success && firstPageResult.data) {
        yield {
          type: 'products',
          source: 'realtime-search',
          products: firstPageResult.data,
          count: firstPageResult.data.length,
        };

        // STEP 3: START BACKGROUND FETCH FOR NEXT 30 PRODUCTS
        yield {
          type: 'api_progress',
          message: 'Fetching more products in background...',
          source: 'realtime-search',
        };

        // Start background fetch (don't await - let it run in background)
        this.fetchMoreProductsInBackground(
          params.query,
          firstPageResult.currentPage! + 1
        )
          .then((moreProducts) => {
            console.log(
              `🔄 Background fetch completed: ${moreProducts.length} additional products`
            );
          })
          .catch((error) => {
            console.error('Background fetch error:', error);
          });

        // If deep search is enabled, also fetch from SerpAPI with optimization
        if (deepSearch) {
          yield {
            type: 'api_progress',
            message: 'Optimizing search query with AI...',
            source: 'prompt-optimization',
          };

          // Optimize the search query using OpenAI
          const optimizationResult = await this.promptOptimizer.optimizeSearchQuery(params.query);
          
          let searchQuery = params.query;
          if (optimizationResult.success && optimizationResult.data) {
            searchQuery = optimizationResult.data.optimizedQuery;
            
            yield {
              type: 'api_progress',
              message: `Optimized query: "${optimizationResult.data.optimizedQuery}"`,
              source: 'prompt-optimization',
            };

            console.log(`🔍 Query optimized: "${params.query}" → "${searchQuery}"`);
          } else {
            console.log(`⚠️ Query optimization failed, using original: ${optimizationResult.error}`);
          }

          yield {
            type: 'api_progress',
            message: 'Searching Google Shopping with optimized query...',
            source: 'serpapi',
          };

          const serpapiResult =
            await this.productService.serpapi.searchProducts(
              searchQuery,
              params.limit || 30,
              this.productService.openai
            );

          if (serpapiResult.success && serpapiResult.data) {
            yield {
              type: 'products',
              source: 'serpapi',
              products: serpapiResult.data,
              count: serpapiResult.data.length,
            };
          }
        }
      } else {
        yield {
          type: 'error',
          source: 'realtime-search',
          error: firstPageResult.error || 'Failed to fetch products',
        };
      }

      // Step 4: Complete
      yield {
        type: 'complete',
        message: 'Search completed - more products loading in background',
      };
    } catch (error) {
      yield {
        type: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Background method to fetch more products
   */
  private async fetchMoreProductsInBackground(
    query: string,
    page: number
  ): Promise<any[]> {
    try {
      const result = await this.realtimeSearch.searchProductsPaginated(query, {
        limit: 30,
        page,
      });

      if (result.success && result.data) {
        console.log(
          `🔄 Background fetch: Found ${result.data.length} products on page ${page}`
        );
        return result.data;
      }

      return [];
    } catch (error) {
      console.error('Background fetch error:', error);
      return [];
    }
  }

  /**
   * Main streaming search method - Only uses SerpAPI and Realtime Search
   */
  async *streamSearch(
    params: SearchParams,
    deepSearch: boolean = false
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
        { limit: params.limit || 75 }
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

      // STEP 3: HIT SERPAPI - ONLY FOR DEEP SEARCH
      if (deepSearch) {
        yield {
          type: 'api_progress',
          message: 'Optimizing search query with AI...',
          source: 'prompt-optimization',
        };

        // Step 3a: Optimize the search query using OpenAI
        const optimizationResult = await this.promptOptimizer.optimizeSearchQuery(params.query);
        
        let searchQuery = params.query;
        let searchVariations: string[] = [params.query];

        if (optimizationResult.success && optimizationResult.data) {
          searchQuery = optimizationResult.data.optimizedQuery;
          searchVariations = optimizationResult.data.keywords;
          
          yield {
            type: 'api_progress',
            message: `Optimized query: "${optimizationResult.data.optimizedQuery}"`,
            source: 'prompt-optimization',
          };

          console.log(`🔍 Query optimized: "${params.query}" → "${searchQuery}"`);
          console.log(`📝 Strategy: ${optimizationResult.data.searchStrategy}`);
          console.log(`🏷️ Keywords: ${optimizationResult.data.keywords.join(', ')}`);
        } else {
          console.log(`⚠️ Query optimization failed, using original: ${optimizationResult.error}`);
        }

        yield {
          type: 'api_progress',
          message: 'Running deep search with optimized query...',
          source: 'serpapi',
        };

        // Step 3b: Search with the optimized query
        const serpapiResult = await this.productService.serpapi.searchProducts(
          searchQuery,
          params.limit || 60,
          this.productService.openai
        );

        console.log(
          `🛒 SerpAPI Deep Search Result: success=${serpapiResult.success}, dataLength=${serpapiResult.data?.length || 0}`
        );

        if (serpapiResult.success && serpapiResult.data) {
          const normalizedProducts = this.productService.normalizeProducts(
            serpapiResult.data,
            'serpapi'
          );
          console.log(
            `🛒 SerpAPI Deep Search Normalized: ${normalizedProducts.length} products`
          );
          yield {
            type: 'products',
            source: 'serpapi',
            products: normalizedProducts,
            count: normalizedProducts.length,
          };
        } else {
          console.log(
            `❌ SerpAPI Deep Search failed: ${serpapiResult.error || 'Unknown error'}`
          );
        }

        // Step 3c: Try additional search variations for more comprehensive results
        if (searchVariations.length > 1) {
          yield {
            type: 'api_progress',
            message: 'Searching with additional keyword variations...',
            source: 'serpapi-variations',
          };

          // Try the first 2 additional variations (to avoid too many API calls)
          const additionalVariations = searchVariations.slice(1, 3);
          
          for (const variation of additionalVariations) {
            try {
              const variationResult = await this.productService.serpapi.searchProducts(
                variation,
                Math.floor((params.limit || 60) / 2), // Use half the limit for variations
                this.productService.openai
              );

              if (variationResult.success && variationResult.data) {
                const normalizedVariationProducts = this.productService.normalizeProducts(
                  variationResult.data,
                  'serpapi'
                );
                
                console.log(
                  `🛒 SerpAPI Variation "${variation}": ${normalizedVariationProducts.length} products`
                );
                
                yield {
                  type: 'products',
                  source: 'serpapi-variations',
                  products: normalizedVariationProducts,
                  count: normalizedVariationProducts.length,
                };
              }
            } catch (variationError) {
              console.log(`⚠️ Variation search failed for "${variation}":`, variationError);
            }
          }
        }
      } else {
        console.log('🔍 Skipping SerpAPI - using realtime search only');
      }

      // Step 4: Complete
      yield {
        type: 'complete',
        message: 'Search completed successfully',
      };
    } catch (error) {
      yield {
        type: 'error',
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }
}
