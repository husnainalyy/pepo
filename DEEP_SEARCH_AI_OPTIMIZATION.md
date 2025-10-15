# AI-Enhanced Deep Search Feature

## Overview

The deep search functionality has been enhanced with AI-powered query optimization to maximize product discovery. When users click "AI Deep search", the system now uses OpenAI to optimize the search query before searching on SERP (Google Shopping).

## How It Works

### 1. Query Optimization

- **Input**: User's original search query (e.g., "blue jacket")
- **Process**: OpenAI analyzes the query and generates an optimized version
- **Output**: Enhanced query with synonyms, variations, and search-friendly terms

### 2. Search Strategy

The AI optimization includes:

- **Synonym expansion**: "jacket" → "jacket coat outerwear blazer"
- **Material variations**: "leather" → "leather genuine leather faux leather"
- **Style variations**: "casual" → "casual everyday relaxed"
- **Brand considerations**: Includes both generic and brand-specific terms
- **Price range targeting**: Covers budget, mid-range, and luxury segments

### 3. Multi-Variation Search

After optimization, the system:

1. Searches with the optimized query
2. Performs additional searches with keyword variations
3. Combines results from multiple search approaches
4. Returns a comprehensive set of products

## Implementation Details

### New Files

- `src/services/promptOptimizationService.ts` - Core optimization service
- `test-prompt-optimization.js` - Test script for verification

### Modified Files

- `src/services/streamingSearchService.ts` - Integrated optimization into deep search flow
- `src/app/product-search/components/ProductSearchDashboard.tsx` - Updated UI labels

### API Flow

```
User Query → OpenAI Optimization → Optimized Query → SerpAPI Search → Additional Variations → Combined Results
```

## Example Optimization

**Input Query**: "blue jacket"
**Optimized Query**: "blue jacket coat outerwear blazer"
**Keywords**: ["blue jacket", "coat", "outerwear", "blazer", "blue coat"]
**Strategy**: "Expanded with synonyms and alternative terminology"

## Benefits

1. **Maximum Product Discovery**: Finds products that might be missed with basic queries
2. **Better Search Coverage**: Covers different retailers and market segments
3. **Improved Relevance**: AI understands context and user intent
4. **Comprehensive Results**: Multiple search variations ensure thorough coverage

## Usage

Users simply click the "AI Deep search" button instead of the regular search. The system automatically:

- Optimizes the query using AI
- Shows optimization progress in the loading messages
- Performs comprehensive searches
- Returns maximum relevant products

## Technical Notes

- Uses GPT-4o for query optimization
- Fallback mechanisms ensure reliability
- Rate limiting prevents API overuse
- Error handling maintains user experience
- Background processing for additional variations

## Testing

Run the test script to verify functionality:

```bash
node test-prompt-optimization.js
```

This will test the optimization service with various query types and show the transformation process.
