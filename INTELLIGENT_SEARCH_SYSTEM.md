# Intelligent Search Categorization System

## Overview

The new intelligent search system uses OpenAI to analyze user queries and dynamically determine which APIs to use and how many products to fetch from each source. This ensures optimal results based on the search intent.

## How It Works

### 1. Query Analysis

When a user searches, the system first sends the query to OpenAI with detailed instructions about:

- Available APIs and their strengths
- Product categories and optimal API matches
- Guidelines for determining relevance

### 2. API Selection

Based on the analysis, the system determines:

- **Category**: fashion, electronics, beauty, toys, home goods, etc.
- **Enabled APIs**: Only relevant APIs are called
- **Product Counts**: Optimal number of products per API (0-50)
- **Priority**: Order of API execution

### 3. Dynamic Search Execution

Instead of calling all APIs with fixed counts, the system:

- Only calls enabled APIs
- Uses intelligent product counts
- Processes results dynamically
- Provides better user experience

## API Strengths

| API                     | Best For                                                      | Examples                            |
| ----------------------- | ------------------------------------------------------------- | ----------------------------------- |
| **SerpAPI**             | General products, electronics, home goods, toys               | Google Shopping results             |
| **Rainforest (Amazon)** | Electronics, books, home goods, general merchandise           | Wide selection, competitive pricing |
| **eBay**                | Collectibles, vintage items, electronics, general merchandise | Unique items, auctions              |
| **Poshmark**            | Fashion, clothing, accessories, shoes, bags                   | Pre-owned fashion, unique styles    |
| **Farfetch**            | Luxury fashion, designer items, high-end clothing             | Premium brands, luxury goods        |
| **Target**              | Home goods, toys, general merchandise, electronics            | Everyday items, family products     |
| **Sephora**             | Beauty, cosmetics, skincare, fragrances                       | Professional beauty products        |

## Example Categorizations

### Fashion Query: "designer handbag"

- **Category**: fashion
- **Enabled APIs**: Poshmark (25), Farfetch (20), SerpAPI (20), eBay (10)
- **Disabled**: Amazon, Target, Sephora
- **Reasoning**: Focus on fashion-specific retailers

### Electronics Query: "iPhone 15 Pro"

- **Category**: electronics
- **Enabled APIs**: Amazon (25), eBay (20), Target (15), SerpAPI (20)
- **Disabled**: Poshmark, Farfetch, Sephora
- **Reasoning**: Focus on electronics retailers

### Beauty Query: "makeup foundation"

- **Category**: beauty
- **Enabled APIs**: Sephora (30), SerpAPI (20), Amazon (15)
- **Disabled**: Poshmark, Farfetch, eBay, Target
- **Reasoning**: Focus on beauty specialists

### Toys Query: "lego set"

- **Category**: toys
- **Enabled APIs**: Amazon (25), Target (20), SerpAPI (20), eBay (10)
- **Disabled**: Poshmark, Farfetch, Sephora
- **Reasoning**: Focus on toy retailers

## Benefits

1. **Relevant Results**: Only search relevant APIs
2. **Better Performance**: Fewer unnecessary API calls
3. **Cost Efficiency**: Reduced API usage costs
4. **User Experience**: More targeted results
5. **Scalability**: Easy to add new APIs and categories

## Implementation Details

### SearchCategorizationService

- Uses OpenAI GPT-4o for intelligent analysis
- Provides fallback categorization based on keywords
- Returns structured recommendations

### Dynamic API Processing

- Creates API promises only for enabled sources
- Processes results with consistent error handling
- Streams results to frontend in real-time

### Frontend Integration

- Receives categorization info before products
- Shows search strategy to users
- Displays results from relevant sources only

## Configuration

The system can be customized by modifying:

- API strength definitions in the prompt
- Category detection logic
- Fallback strategies
- Product count limits

## Monitoring

The system logs:

- Query categorization results
- Enabled APIs and product counts
- Search strategy reasoning
- Performance metrics

This intelligent approach ensures users get the most relevant results for their specific search intent while optimizing API usage and costs.
