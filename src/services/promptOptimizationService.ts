import { OpenAIIntegration } from './integrations/openai';
import { ApiResponse } from '@/types/product';

export interface OptimizedSearchQuery {
  originalQuery: string;
  optimizedQuery: string;
  searchStrategy: string;
  keywords: string[];
  reasoning: string;
}

export class PromptOptimizationService {
  private openai: OpenAIIntegration;

  constructor() {
    this.openai = new OpenAIIntegration();
  }

  /**
   * Optimize a search query using OpenAI to maximize product discovery
   */
  async optimizeSearchQuery(query: string): Promise<ApiResponse<OptimizedSearchQuery>> {
    try {
      const response = await this.openai['openai'].chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a product search optimization expert. Your job is to transform user queries into highly effective search terms that will discover the maximum number of relevant products across different retailers and platforms.

CRITICAL OBJECTIVES:
1. Maximize product discovery - find as many relevant products as possible
2. Use diverse terminology that different retailers use
3. Include synonyms, alternative names, and related terms
4. Consider different price ranges and quality levels
5. Include brand variations and generic terms
6. Use terms that work well with Google Shopping and other search engines

OPTIMIZATION STRATEGIES:
- Expand generic terms with specific alternatives
- Include both formal and casual terminology
- Add material, color, and style variations
- Include both brand names and generic descriptions
- Consider seasonal and trending terms
- Add size, gender, and demographic variations

OUTPUT FORMAT (JSON only):
{
  "originalQuery": "user's original query",
  "optimizedQuery": "the best single search term for maximum results",
  "searchStrategy": "brief explanation of the optimization approach",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "reasoning": "detailed explanation of why this optimization will find more products"
}

Return ONLY the JSON object, no markdown formatting.`,
          },
          {
            role: 'user',
            content: `Optimize this search query to find the maximum number of relevant products: "${query}"`,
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
          source: 'prompt-optimization',
        };
      }

      try {
        const cleanContent = content
          .trim()
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');

        const parsed = JSON.parse(cleanContent);

        // Validate the response structure
        if (!parsed.optimizedQuery || !parsed.keywords || !Array.isArray(parsed.keywords)) {
          throw new Error('Invalid response structure from OpenAI');
        }

        const optimizedQuery: OptimizedSearchQuery = {
          originalQuery: query,
          optimizedQuery: parsed.optimizedQuery,
          searchStrategy: parsed.searchStrategy || 'General optimization',
          keywords: parsed.keywords.slice(0, 5), // Limit to 5 keywords
          reasoning: parsed.reasoning || 'Query optimized for maximum product discovery',
        };

        console.log(`🔍 Query optimized: "${query}" → "${optimizedQuery.optimizedQuery}"`);
        console.log(`📝 Strategy: ${optimizedQuery.searchStrategy}`);
        console.log(`🏷️ Keywords: ${optimizedQuery.keywords.join(', ')}`);

        return {
          success: true,
          data: optimizedQuery,
          source: 'prompt-optimization',
        };
      } catch (parseError) {
        console.error('Failed to parse OpenAI response:', parseError);
        
        // Fallback optimization
        const fallbackOptimized = this.createFallbackOptimization(query);
        return {
          success: true,
          data: fallbackOptimized,
          source: 'prompt-optimization-fallback',
        };
      }
    } catch (error) {
      console.error('Prompt optimization error:', error);
      
      // Fallback optimization
      const fallbackOptimized = this.createFallbackOptimization(query);
      return {
        success: true,
        data: fallbackOptimized,
        source: 'prompt-optimization-fallback',
      };
    }
  }

  /**
   * Create a fallback optimization when OpenAI fails
   */
  private createFallbackOptimization(query: string): OptimizedSearchQuery {
    const lowerQuery = query.toLowerCase();
    
    // Basic optimization strategies
    let optimizedQuery = query;
    const keywords: string[] = [query];
    
    // Add common variations
    if (lowerQuery.includes('jacket')) {
      optimizedQuery = `${query} coat outerwear`;
      keywords.push('coat', 'outerwear', 'blazer', 'cardigan');
    } else if (lowerQuery.includes('shirt')) {
      optimizedQuery = `${query} top blouse`;
      keywords.push('top', 'blouse', 'tee', 't-shirt');
    } else if (lowerQuery.includes('pants')) {
      optimizedQuery = `${query} trousers bottoms`;
      keywords.push('trousers', 'bottoms', 'jeans', 'slacks');
    } else if (lowerQuery.includes('shoes')) {
      optimizedQuery = `${query} footwear sneakers`;
      keywords.push('footwear', 'sneakers', 'boots', 'sandals');
    } else if (lowerQuery.includes('bag')) {
      optimizedQuery = `${query} purse handbag`;
      keywords.push('purse', 'handbag', 'tote', 'backpack');
    } else {
      // Generic optimization
      optimizedQuery = `${query} best quality`;
      keywords.push('best', 'quality', 'premium', 'top rated');
    }

    return {
      originalQuery: query,
      optimizedQuery,
      searchStrategy: 'Basic keyword expansion and synonym addition',
      keywords: keywords.slice(0, 5),
      reasoning: 'Applied basic optimization strategies to expand search coverage',
    };
  }

  /**
   * Generate multiple search variations for comprehensive product discovery
   */
  async generateSearchVariations(query: string): Promise<ApiResponse<string[]>> {
    try {
      const response = await this.openai['openai'].chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a product search expert. Generate 8 different search variations for a product query that will find unique products across different retailers and price points.

Each variation should:
- Target different retailers and market segments
- Use different terminology and synonyms
- Include various price ranges (budget, mid-range, luxury)
- Use different descriptive terms
- Target different demographics or use cases

Return ONLY a JSON array of 8 search strings, no explanations.`,
          },
          {
            role: 'user',
            content: `Generate 8 search variations for: "${query}"`,
          },
        ],
        temperature: 0.8,
        max_tokens: 800,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return {
          success: false,
          error: 'No response content from OpenAI',
          source: 'search-variations',
        };
      }

      try {
        const cleanContent = content
          .trim()
          .replace(/```json\s*/g, '')
          .replace(/```\s*/g, '');

        const variations = JSON.parse(cleanContent);
        
        if (!Array.isArray(variations)) {
          throw new Error('Response is not an array');
        }

        const validVariations = variations
          .slice(0, 8)
          .filter((v: any) => typeof v === 'string' && v.trim().length > 0)
          .map((v: string) => v.trim());

        if (validVariations.length === 0) {
          throw new Error('No valid variations found');
        }

        console.log(`🔄 Generated ${validVariations.length} search variations for: "${query}"`);

        return {
          success: true,
          data: validVariations,
          source: 'search-variations',
        };
      } catch (parseError) {
        console.error('Failed to parse search variations:', parseError);
        
        // Fallback variations
        const fallbackVariations = this.createFallbackVariations(query);
        return {
          success: true,
          data: fallbackVariations,
          source: 'search-variations-fallback',
        };
      }
    } catch (error) {
      console.error('Search variations error:', error);
      
      // Fallback variations
      const fallbackVariations = this.createFallbackVariations(query);
      return {
        success: true,
        data: fallbackVariations,
        source: 'search-variations-fallback',
      };
    }
  }

  /**
   * Create fallback search variations
   */
  private createFallbackVariations(query: string): string[] {
    const baseVariations = [
      query,
      `best ${query}`,
      `premium ${query}`,
      `affordable ${query}`,
      `${query} 2024`,
      `top rated ${query}`,
      `quality ${query}`,
      `popular ${query}`,
    ];

    return baseVariations.slice(0, 8);
  }
}
