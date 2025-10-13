import OpenAI from 'openai';

export interface SearchCategory {
  category: string;
  confidence: number;
  reasoning: string;
}

export interface ApiRecommendation {
  api: string;
  enabled: boolean;
  productCount: number;
  priority: number;
  reasoning: string;
}

export interface SearchStrategy {
  query: string;
  category: SearchCategory;
  totalProducts: number;
  apiRecommendations: ApiRecommendation[];
  searchStrategy: string;
}

export class SearchCategorizationService {
  private openai: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
    this.openai = new OpenAI({ apiKey });
  }

  /**
   * Analyze a search query and determine the best API strategy
   */
  async categorizeSearch(query: string): Promise<SearchStrategy> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are an expert e-commerce search strategist. Analyze search queries and recommend the best APIs and product counts for optimal results.

Available APIs and their strengths:
- Perplexity (Search API): Best for FASHION ONLY - finds real product URLs from web search (30 products: 10 luxury, 10 mid-range, 10 budget)
- SerpAPI (Google Shopping): Best for ALL products - general items, fashion, electronics, home goods, toys, books
- Rainforest (Amazon): Best for electronics, books, home goods, general merchandise, toys
- eBay: Best for collectibles, vintage items, electronics, general merchandise, toys
- Poshmark: Best for fashion, clothing, accessories, shoes, bags
- Farfetch: Best for luxury fashion, designer items, high-end clothing
- Target: Best for home goods, toys, general merchandise, electronics
- Sephora: Best for beauty, cosmetics, skincare, fragrances

Your task:
1. Categorize the search query (fashion, electronics, beauty, toys, home goods, etc.)
2. Determine which APIs are most relevant
3. Assign appropriate product counts (0-50 per API, total should be 50-100)
4. Provide reasoning for each recommendation
5. For FASHION queries, ENABLE Perplexity (30 products), SerpAPI (20), Poshmark (20), Farfetch (20)

Return ONLY a JSON object with this exact structure:
{
  "category": {
    "category": "string (fashion/electronics/beauty/electronics/toys/home_goods/etc)",
    "confidence": 0.95,
    "reasoning": "Why this category fits"
  },
  "totalProducts": 90,
  "apiRecommendations": [
    {
      "api": "perplexity",
      "enabled": true,
      "productCount": 30,
      "priority": 1,
      "reasoning": "Perplexity Search API finds real product URLs from web search - FASHION ONLY"
    },
    {
      "api": "serpapi",
      "enabled": true,
      "productCount": 20,
      "priority": 2,
      "reasoning": "Google Shopping has excellent coverage for all product types"
    },
    {
      "api": "rainforest", 
      "enabled": true,
      "productCount": 20,
      "priority": 2,
      "reasoning": "Amazon has excellent electronics selection"
    },
    {
      "api": "ebay",
      "enabled": true,
      "productCount": 15,
      "priority": 3,
      "reasoning": "eBay good for electronics variety"
    },
    {
      "api": "poshmark",
      "enabled": false,
      "productCount": 0,
      "priority": 0,
      "reasoning": "Not relevant for electronics"
    },
    {
      "api": "farfetch",
      "enabled": false,
      "productCount": 0,
      "priority": 0,
      "reasoning": "Not relevant for electronics"
    },
    {
      "api": "target",
      "enabled": true,
      "productCount": 15,
      "priority": 4,
      "reasoning": "Target has good electronics selection"
    },
    {
      "api": "sephora",
      "enabled": false,
      "productCount": 0,
      "priority": 0,
      "reasoning": "Not relevant for electronics"
    }
  ],
  "searchStrategy": "Focus on electronics retailers with good variety and competitive pricing"
}

Guidelines:
- For FASHION queries: MUST enable Perplexity (30 products), SerpAPI (20), Poshmark (20), Farfetch (20). NEVER use Amazon/eBay for fashion
- For ELECTRONICS queries: Prioritize Amazon, eBay, Target, SerpAPI, disable Perplexity and fashion APIs
- For BEAUTY queries: Prioritize Sephora, SerpAPI, disable Perplexity, limit other APIs
- For TOYS queries: Prioritize Amazon, Target, eBay, SerpAPI, disable Perplexity and fashion/beauty APIs
- For HOME GOODS: Prioritize Amazon, Target, SerpAPI, disable Perplexity and fashion/beauty APIs
- Perplexity Search API is ONLY for fashion - it uses web search to find real product URLs
- Always include SerpAPI for general coverage (it works for ALL product types)
- Total products should be 50-100
- Disable APIs that are clearly irrelevant (0 products, priority 0)`,
          },
          {
            role: 'user',
            content: `Analyze this search query and provide API recommendations: "${query}"`,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response content from OpenAI');
      }

      // Parse the JSON response
      let cleanContent = content.trim();
      cleanContent = cleanContent
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '');

      const strategy: SearchStrategy = JSON.parse(cleanContent);

      // Validate the response structure
      if (
        !strategy.category ||
        !strategy.apiRecommendations ||
        !Array.isArray(strategy.apiRecommendations)
      ) {
        throw new Error('Invalid response structure from OpenAI');
      }

      // Ensure we have all required APIs
      const requiredApis = [
        'perplexity',
        'serpapi',
        'rainforest',
        'ebay',
        'poshmark',
        'farfetch',
        'target',
        'sephora',
      ];
      const providedApis = strategy.apiRecommendations.map((rec) => rec.api);
      const missingApis = requiredApis.filter(
        (api) => !providedApis.includes(api)
      );

      if (missingApis.length > 0) {
        // Add missing APIs with default disabled state
        missingApis.forEach((api) => {
          strategy.apiRecommendations.push({
            api,
            enabled: false,
            productCount: 0,
            priority: 0,
            reasoning: `Not relevant for ${strategy.category.category} search`,
          });
        });
      }

      // Clean, structured logging
      const enabledApis = strategy.apiRecommendations
        .filter((rec) => rec.enabled)
        .map((rec) => `${rec.api}(${rec.productCount})`)
        .join(', ');

      console.log(
        `\n🔍 SEARCH: "${query}" | Category: ${strategy.category.category.toUpperCase()}`
      );
      console.log(
        `📊 Strategy: ${enabledApis} → ${strategy.totalProducts} products total`
      );

      return strategy;
    } catch (error) {
      console.error('Search categorization error:', error);

      // Fallback to default strategy
      return this.getDefaultStrategy(query);
    }
  }

  /**
   * Get a default search strategy when categorization fails
   */
  private getDefaultStrategy(query: string): SearchStrategy {
    const lowerQuery = query.toLowerCase();

    // Simple keyword-based categorization
    let category = 'general';
    const totalProducts = 80;
    let apiRecommendations: ApiRecommendation[] = [];

    if (
      lowerQuery.includes('fashion') ||
      lowerQuery.includes('clothing') ||
      lowerQuery.includes('dress') ||
      lowerQuery.includes('shirt') ||
      lowerQuery.includes('jacket') ||
      lowerQuery.includes('shoes')
    ) {
      category = 'fashion';
      apiRecommendations = [
        {
          api: 'perplexity',
          enabled: true,
          productCount: 30,
          priority: 1,
          reasoning:
            'Perplexity AI to get categorized product URLs (luxury/normal/cheap)',
        },
        {
          api: 'serpapi',
          enabled: true,
          productCount: 20,
          priority: 2,
          reasoning: 'Google Shopping for general fashion',
        },
        {
          api: 'poshmark',
          enabled: true,
          productCount: 20,
          priority: 3,
          reasoning: 'Poshmark specializes in fashion',
        },
        {
          api: 'farfetch',
          enabled: true,
          productCount: 20,
          priority: 4,
          reasoning: 'Farfetch for luxury fashion',
        },
        {
          api: 'rainforest',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not used for fashion - replaced by Perplexity',
        },
        {
          api: 'ebay',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not used for fashion - replaced by Perplexity',
        },
        {
          api: 'target',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Limited fashion selection',
        },
        {
          api: 'sephora',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for fashion',
        },
      ];
    } else if (
      lowerQuery.includes('beauty') ||
      lowerQuery.includes('makeup') ||
      lowerQuery.includes('cosmetic') ||
      lowerQuery.includes('skincare') ||
      lowerQuery.includes('perfume') ||
      lowerQuery.includes('lipstick')
    ) {
      category = 'beauty';
      apiRecommendations = [
        {
          api: 'serpapi',
          enabled: true,
          productCount: 20,
          priority: 1,
          reasoning: 'Google Shopping for general beauty',
        },
        {
          api: 'sephora',
          enabled: true,
          productCount: 30,
          priority: 2,
          reasoning: 'Sephora specializes in beauty',
        },
        {
          api: 'rainforest',
          enabled: true,
          productCount: 15,
          priority: 3,
          reasoning: 'Amazon has good beauty selection',
        },
        {
          api: 'poshmark',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Limited beauty selection',
        },
        {
          api: 'farfetch',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for beauty',
        },
        {
          api: 'ebay',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Limited beauty selection',
        },
        {
          api: 'target',
          enabled: true,
          productCount: 10,
          priority: 4,
          reasoning: 'Target has beauty section',
        },
      ];
    } else if (
      lowerQuery.includes('toy') ||
      lowerQuery.includes('game') ||
      lowerQuery.includes('puzzle') ||
      lowerQuery.includes('doll') ||
      lowerQuery.includes('lego')
    ) {
      category = 'toys';
      apiRecommendations = [
        {
          api: 'serpapi',
          enabled: true,
          productCount: 20,
          priority: 1,
          reasoning: 'Google Shopping for general toys',
        },
        {
          api: 'rainforest',
          enabled: true,
          productCount: 25,
          priority: 2,
          reasoning: 'Amazon has excellent toy selection',
        },
        {
          api: 'target',
          enabled: true,
          productCount: 20,
          priority: 3,
          reasoning: 'Target has great toy department',
        },
        {
          api: 'ebay',
          enabled: true,
          productCount: 10,
          priority: 4,
          reasoning: 'eBay for vintage/collectible toys',
        },
        {
          api: 'poshmark',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for toys',
        },
        {
          api: 'farfetch',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for toys',
        },
        {
          api: 'sephora',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for toys',
        },
      ];
    } else if (
      lowerQuery.includes('electronic') ||
      lowerQuery.includes('phone') ||
      lowerQuery.includes('laptop') ||
      lowerQuery.includes('computer') ||
      lowerQuery.includes('camera') ||
      lowerQuery.includes('headphone')
    ) {
      category = 'electronics';
      apiRecommendations = [
        {
          api: 'serpapi',
          enabled: true,
          productCount: 20,
          priority: 1,
          reasoning: 'Google Shopping for general electronics',
        },
        {
          api: 'rainforest',
          enabled: true,
          productCount: 25,
          priority: 2,
          reasoning: 'Amazon has excellent electronics',
        },
        {
          api: 'ebay',
          enabled: true,
          productCount: 20,
          priority: 3,
          reasoning: 'eBay has good electronics variety',
        },
        {
          api: 'target',
          enabled: true,
          productCount: 15,
          priority: 4,
          reasoning: 'Target has electronics section',
        },
        {
          api: 'poshmark',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for electronics',
        },
        {
          api: 'farfetch',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for electronics',
        },
        {
          api: 'sephora',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Not relevant for electronics',
        },
      ];
    } else {
      // General/default category
      apiRecommendations = [
        {
          api: 'serpapi',
          enabled: true,
          productCount: 25,
          priority: 1,
          reasoning: 'Google Shopping for general coverage',
        },
        {
          api: 'rainforest',
          enabled: true,
          productCount: 20,
          priority: 2,
          reasoning: 'Amazon has wide selection',
        },
        {
          api: 'ebay',
          enabled: true,
          productCount: 15,
          priority: 3,
          reasoning: 'eBay for variety',
        },
        {
          api: 'target',
          enabled: true,
          productCount: 15,
          priority: 4,
          reasoning: 'Target for general merchandise',
        },
        {
          api: 'poshmark',
          enabled: true,
          productCount: 10,
          priority: 5,
          reasoning: 'Poshmark for fashion items',
        },
        {
          api: 'farfetch',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Limited general relevance',
        },
        {
          api: 'sephora',
          enabled: false,
          productCount: 0,
          priority: 0,
          reasoning: 'Limited general relevance',
        },
      ];
    }

    return {
      query,
      category: {
        category,
        confidence: 0.8,
        reasoning: `Categorized as ${category} based on keyword analysis`,
      },
      totalProducts,
      apiRecommendations,
      searchStrategy: `Optimized search strategy for ${category} products`,
    };
  }
}
