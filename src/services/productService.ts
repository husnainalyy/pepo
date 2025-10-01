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
  }

  /**
   * Main search method that uses only SerpAPI for now
   */
  async searchProducts(params: SearchParams): Promise<ApiResponse<Product[]>> {
    try {
      console.log('🔍 Starting product search with SerpAPI...');

      // Only use SerpAPI for now
      const serpApiResult = await this.serpapi.searchProducts(
        params.query,
        Math.min(params.limit || 8, 8)
      );

      if (!serpApiResult.success) {
        console.error(
          '❌ ProductService: SerpAPI search failed:',
          serpApiResult.error
        );
        return {
          success: false,
          error: `SerpAPI Error: ${serpApiResult.error}`,
          source: 'serpapi',
        };
      }

      // Process SerpAPI results
      const serpProducts = ProductNormalizationService.normalizeProducts(
        serpApiResult.data || [],
        'serpapi'
      );

      if (serpProducts.length === 0) {
        return {
          success: false,
          error: 'No products found from SerpAPI',
          source: 'serpapi',
        };
      }

      console.log(`✅ Found ${serpProducts.length} products from SerpAPI`);

      // Apply filters
      const filteredProducts = ProductNormalizationService.filterByPriceRange(
        serpProducts,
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
        source: 'serpapi',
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
   * Normalize products from different sources
   */
  normalizeProducts(products: any[], source: string): Product[] {
    return ProductNormalizationService.normalizeProducts(products, source);
  }
}
