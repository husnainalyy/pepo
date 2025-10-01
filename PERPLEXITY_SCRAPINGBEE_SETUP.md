# Perplexity + ScrapingBee Setup for Fashion Search

## Overview

For **fashion** category searches, the system now uses a specialized approach:

1. **Perplexity AI** - Gets 30 categorized product URLs (10 luxury, 10 normal, 10 cheap brands)
2. **ScrapingBee** - Scrapes those URLs to extract product details
3. **No Amazon/eBay** - These services are excluded for fashion searches

This approach provides better fashion product diversity across different price tiers and brands.

## How It Works

### Search Flow for Fashion Queries

```
User searches: "leather jacket"
    ↓
OpenAI categorizes as "fashion"
    ↓
System activates:
  1. Perplexity AI (30 products)
  2. SerpAPI (20 products)
  3. Poshmark (20 products)
  4. Farfetch (20 products)
  ✗ Amazon/eBay are DISABLED
    ↓
Perplexity asks for 30 URLs categorized by price:
  - 10 Luxury brands (e.g., Gucci, Prada, Saint Laurent)
  - 10 Normal brands (e.g., Zara, H&M, Mango)
  - 10 Cheap brands (e.g., SHEIN, Forever 21, Uniqlo)
    ↓
ScrapingBee scrapes all 30 URLs to get:
  - Title, Price, Image
  - Brand, Description
  - Rating, Reviews
  - Availability
    ↓
Results are normalized and streamed to frontend
```

## API Keys Setup

### 1. Perplexity AI API Key

**Get your API key:**

- Visit: https://www.perplexity.ai/settings/api
- Sign up or log in
- Navigate to API settings
- Create a new API key
- Copy the key (starts with `pplx-`)

**Pricing:**

- Pay-as-you-go model
- ~$0.001 per request for `llama-3.1-sonar-large-128k-online`
- Each fashion search makes 1 request

**Environment Variable:**

```bash
PERPLEXITY_API_KEY=pplx-your-api-key-here
```

### 2. ScrapingBee API Key

**Get your API key:**

- Visit: https://www.scrapingbee.com/
- Sign up for an account
- Go to Account settings
- Copy your API key

**Pricing:**

- Free tier: 1,000 API credits
- Paid plans start at $49/month for 150,000 credits
- Each scrape uses ~1-10 credits depending on complexity
- Fashion search scrapes 30 URLs = ~30-300 credits per search

**Environment Variable:**

```bash
SCRAPINGBEE_API_KEY=your-scrapingbee-api-key
```

## Configuration

### Enable/Disable Perplexity for Fashion

The logic is in `src/services/searchCategorization.ts`:

```typescript
if (category === 'fashion') {
  apiRecommendations = [
    {
      api: 'perplexity',
      enabled: true, // Set to false to disable
      productCount: 30,
      priority: 1,
      reasoning: 'Perplexity AI to get categorized product URLs',
    },
    // ...
  ];
}
```

### Adjust Product Counts

In `src/services/searchCategorization.ts`, you can modify:

```typescript
{
  api: 'perplexity',
  enabled: true,
  productCount: 30,  // Change this (total URLs to get)
  priority: 1,
}
```

Or in `src/services/integrations/perplexity.ts`, modify the prompt to request different quantities per tier.

### Scraping Concurrency

In `src/app/api/products/search-stream/route.ts`:

```typescript
const scrapedResponse = await productService.scrapingbee.scrapeMultipleUrls(
  urlsToScrape,
  5 // Max concurrent scrapes - adjust based on your plan
);
```

## Testing

### Test Fashion Search

```bash
# Start your dev server
npm run dev

# Make a search request for fashion
curl -X POST http://localhost:3000/api/products/search-stream \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"query": "leather jacket", "limit": 90}'
```

### Expected Console Output

```
🧠 Analyzing search query: "leather jacket"
🎯 Search categorization for "leather jacket": {
  category: 'fashion',
  totalProducts: 90,
  enabledApis: 'perplexity(30), serpapi(20), poshmark(20), farfetch(20)'
}
🔮 Perplexity: Getting categorized URLs for "leather jacket"
✅ Perplexity: Got 30 URLs (10 luxury, 10 normal, 10 cheap)
🔮 Perplexity: Got 30 URLs, now scraping with ScrapingBee...
🐝 ScrapingBee: Scraping 30 URLs...
🐝 ScrapingBee: Scraping https://...
✅ ScrapingBee: Scraped product: Gucci Leather Jacket - $2500
...
✅ ScrapingBee: Successfully scraped 28/30 products
✅ Streamed 28 perplexity+scrapingbee products
```

## Product Data Structure

Products scraped by ScrapingBee include:

```typescript
{
  title: "Gucci Leather Biker Jacket",
  price: 2500,
  currency: "USD",
  image: "https://...",
  link: "https://www.gucci.com/...",
  description: "Luxurious leather jacket...",
  brand: "Gucci",
  rating: 4.8,
  reviewCount: 156,
  availability: "In Stock",
  priceCategory: "luxury",  // luxury | normal | cheap
  source: "perplexity+scrapingbee"
}
```

## Error Handling

### Perplexity Fails

- Falls back to other enabled APIs (SerpAPI, Poshmark, Farfetch)
- Error logged: `⚠️ perplexity API unavailable: [error message]`

### ScrapingBee Fails

- Continues with successfully scraped products
- Logs failed URLs
- Returns partial results if any URLs succeed

### Both Fail

- Fashion search continues with:
  - SerpAPI (Google Shopping)
  - Poshmark
  - Farfetch
- Total products reduced but search still functional

## Cost Estimation

### Per Fashion Search (30 products)

**Perplexity:**

- 1 request × $0.001 = $0.001

**ScrapingBee:**

- 30 scrapes × 5 credits avg × $0.00033/credit = $0.05

**Total per search:** ~$0.051

**Monthly costs (100 fashion searches):**

- Perplexity: $0.10
- ScrapingBee: $5.00
- **Total: $5.10/month**

## Troubleshooting

### No results from Perplexity

```bash
# Check API key
echo $PERPLEXITY_API_KEY

# Test API key
curl https://api.perplexity.ai/chat/completions \
  -H "Authorization: Bearer $PERPLEXITY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"llama-3.1-sonar-large-128k-online","messages":[{"role":"user","content":"test"}]}'
```

### ScrapingBee errors

```bash
# Check API key
echo $SCRAPINGBEE_API_KEY

# Test scraping
curl "https://app.scrapingbee.com/api/v1/?api_key=$SCRAPINGBEE_API_KEY&url=https://example.com"
```

### Check logs

```bash
# Enable detailed logging
# In search-stream/route.ts, uncomment console.logs in base.ts
```

## Customization

### Change Perplexity Model

In `src/services/integrations/perplexity.ts`:

```typescript
model: 'llama-3.1-sonar-large-128k-online',  // Current
// Or use:
// 'llama-3.1-sonar-small-128k-online' - Faster, cheaper
// 'llama-3.1-sonar-huge-128k-online' - More accurate, expensive
```

### Customize Price Categories

Modify the Perplexity prompt in `src/services/integrations/perplexity.ts`:

```typescript
const prompt = `I need 30 product URLs for "${query}". Categorize them:

1. LUXURY (10 products): $500+ high-end designer brands
2. NORMAL (10 products): $100-500 mid-range brands  
3. CHEAP (10 products): <$100 budget-friendly brands

...`;
```

### Add More Price Tiers

You can modify to have 4-5 tiers:

- Ultra-luxury
- Luxury
- Premium
- Normal
- Budget

Just update the prompt and response handling.

## Benefits

✅ **Better Brand Diversity** - Gets products from luxury to budget brands  
✅ **No API Limitations** - Not restricted to specific shopping APIs  
✅ **Fresh Data** - Scrapes live product pages  
✅ **Price Categorization** - Users can see different price tiers  
✅ **Real URLs** - Direct links to product pages

## Limitations

⚠️ **Slower** - Scraping takes 10-30 seconds vs 2-5 seconds for APIs  
⚠️ **Cost** - Higher per-search cost than standard APIs  
⚠️ **Failures** - Some URLs may fail to scrape (anti-bot measures)  
⚠️ **Rate Limits** - ScrapingBee has usage limits

## Next Steps

1. Add `.env.local` with your API keys
2. Test with a fashion query
3. Monitor costs in API dashboards
4. Adjust concurrency/counts based on budget
5. Consider caching frequently searched items
