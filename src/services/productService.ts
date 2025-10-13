import { ProductNormalizationService } from './normalization';
import { OpenAIIntegration } from './integrations/openai';
import { SerpApiIntegration } from './integrations/serpapi';
import { RainforestApiIntegration } from './integrations/rainforest';
import { EbayApiIntegration } from './integrations/ebay';
import { PoshmarkApiIntegration } from './integrations/poshmark';
import { FarfetchApiIntegration } from './integrations/farfetch';
import { TargetApiIntegration } from './integrations/target';
import { SephoraApiIntegration } from './integrations/sephora';
import { PerplexityIntegration } from './integrations/perplexity';
import { ScrapingBeeIntegration } from './integrations/scrapingbee';
import { EtsyApiIntegration } from './integrations/etsy';
import { RealtimeSearchIntegration } from './integrations/realtimeSearch';
import { BraveSearchIntegration } from './integrations/brave';
import { Product, SearchParams, ApiResponse } from '@/types/product';

export class ProductService {
  public openai: OpenAIIntegration;
  public serpapi: SerpApiIntegration;
  public rainforest: RainforestApiIntegration;
  public ebay: EbayApiIntegration;
  public poshmark: PoshmarkApiIntegration;
  public farfetch: FarfetchApiIntegration;
  public target: TargetApiIntegration;
  public sephora: SephoraApiIntegration;
  public perplexity: PerplexityIntegration;
  public scrapingbee: ScrapingBeeIntegration;
  public etsy: EtsyApiIntegration;
  public realtimeSearch: RealtimeSearchIntegration;
  public brave: BraveSearchIntegration;

  constructor() {
    this.openai = new OpenAIIntegration();
    this.serpapi = new SerpApiIntegration();
    this.rainforest = new RainforestApiIntegration();
    this.ebay = new EbayApiIntegration();
    this.poshmark = new PoshmarkApiIntegration();
    this.farfetch = new FarfetchApiIntegration();
    this.target = new TargetApiIntegration();
    this.sephora = new SephoraApiIntegration();
    this.perplexity = new PerplexityIntegration();
    this.scrapingbee = new ScrapingBeeIntegration();
    this.etsy = new EtsyApiIntegration();
    this.realtimeSearch = new RealtimeSearchIntegration();
    this.brave = new BraveSearchIntegration();
  }

  /**
   * Main search method with new intelligent strategy
   */
  async searchProducts(params: SearchParams): Promise<ApiResponse<Product[]>> {
    try {
      console.log('🔍 Starting intelligent product search...');

      // Step 1: Detect if query is fashion-related using OpenAI
      const fashionDetection = await this.openai.detectFashionQuery(
        params.query
      );
      const isFashion = fashionDetection.success
        ? fashionDetection.data
        : false;

      console.log(
        `🧠 Query analysis: ${isFashion ? 'Fashion-related' : 'Non-fashion'} query`
      );

      let allProducts: Product[] = [];

      if (isFashion) {
        // Fashion query strategy
        console.log('👗 Using fashion search strategy...');
        allProducts = await this.searchFashionProducts(params);
      } else {
        // Non-fashion query strategy
        console.log('🛍️ Using general product search strategy...');
        allProducts = await this.searchGeneralProducts(params);
      }

      if (allProducts.length === 0) {
        return {
          success: false,
          error: 'No products found from any source',
          source: 'product_service',
        };
      }

      console.log(`✅ Found ${allProducts.length} total products`);

      // Apply filters
      const filteredProducts = ProductNormalizationService.filterByPriceRange(
        allProducts,
        params.minPrice,
        params.maxPrice
      );

      // Sort by relevance
      const sortedProducts =
        ProductNormalizationService.sortProductsByRelevance(
          filteredProducts,
          params.query
        );

      // Limit results
      const finalProducts = sortedProducts.slice(0, params.limit || 50);

      return {
        success: true,
        data: finalProducts,
        source: 'multi_api',
      };
    } catch (error) {
      console.error('Product search error:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
        source: 'product_service',
      };
    }
  }

  /**
   * Search strategy for fashion-related queries
   */
  private async searchFashionProducts(
    params: SearchParams
  ): Promise<Product[]> {
    const allProducts: Product[] = [];
    const limit = Math.min(params.limit || 50, 50);

    try {
      // Parallel API calls for fashion
      const apiPromises = [
        // Poshmark (primary fashion source)
        this.poshmark.searchProducts(params.query, Math.min(limit, 15)),

        // Limited Amazon and eBay (10 products each)
        this.rainforest.searchProducts(params.query, 10),
        this.ebay.searchProducts(params.query, 10),

        // Etsy for handmade/unique fashion items
        this.etsy.searchProducts(params.query, Math.min(limit, 15)),

        // SerpAPI with fashion keywords
        this.serpapi.searchProducts(
          params.query,
          Math.min(limit, 15),
          this.openai
        ),

        // Brave Search for additional fashion products (10-20 products, 5+ per type)
        this.brave.searchWithBrandTargeting(params.query, 20),
      ];

      const results = await Promise.allSettled(apiPromises);

      results.forEach((result, index) => {
        const apiNames = [
          'poshmark',
          'rainforest',
          'ebay',
          'etsy',
          'serpapi',
          'brave',
        ];
        const apiName = apiNames[index];

        if (
          result.status === 'fulfilled' &&
          result.value.success &&
          result.value.data
        ) {
          const normalizedProducts =
            ProductNormalizationService.normalizeProducts(
              result.value.data,
              apiName
            );
          allProducts.push(...normalizedProducts);
          console.log(`✅ ${apiName}: ${normalizedProducts.length} products`);
        } else {
          console.warn(
            `⚠️ ${apiName}: ${result.status === 'fulfilled' ? result.value.error : 'Failed'}`
          );
        }
      });
    } catch (error) {
      console.error('❌ Fashion search error:', error);
    }

    return allProducts;
  }

  /**
   * Search strategy for non-fashion queries
   */
  private async searchGeneralProducts(
    params: SearchParams
  ): Promise<Product[]> {
    const allProducts: Product[] = [];
    const limit = Math.min(params.limit || 50, 50);

    try {
      // Parallel API calls for non-fashion (exclude Farfetch and Poshmark)
      const apiPromises = [
        this.rainforest.searchProducts(params.query, Math.min(limit, 15)),
        this.ebay.searchProducts(params.query, Math.min(limit, 15)),
        this.target.searchProducts(params.query, Math.min(limit, 15)),
        this.etsy.searchProducts(params.query, Math.min(limit, 15)),
        this.serpapi.searchProducts(
          params.query,
          Math.min(limit, 15),
          this.openai
        ),
        // Brave Search for additional products (10-20 products, 5+ per type)
        this.brave.searchProducts(params.query, 20),
      ];

      const results = await Promise.allSettled(apiPromises);

      results.forEach((result, index) => {
        const apiNames = [
          'rainforest',
          'ebay',
          'target',
          'etsy',
          'serpapi',
          'brave',
        ];
        const apiName = apiNames[index];

        if (
          result.status === 'fulfilled' &&
          result.value.success &&
          result.value.data
        ) {
          const normalizedProducts =
            ProductNormalizationService.normalizeProducts(
              result.value.data,
              apiName
            );
          allProducts.push(...normalizedProducts);
          console.log(`✅ ${apiName}: ${normalizedProducts.length} products`);
        } else {
          console.warn(
            `⚠️ ${apiName}: ${result.status === 'fulfilled' ? result.value.error : 'Failed'}`
          );
        }
      });
    } catch (error) {
      console.error('❌ General search error:', error);
    }

    return allProducts;
  }

  /**
   * Normalize products from different sources
   */
  normalizeProducts(products: any[], source: string): Product[] {
    return ProductNormalizationService.normalizeProducts(products, source);
  }
}
