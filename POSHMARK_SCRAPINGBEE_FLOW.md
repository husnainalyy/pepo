# Poshmark Integration with ScrapingBee

## Problem

The Poshmark RapidAPI endpoint (`poshmark-api.p.rapidapi.com`) only returns minimal data:

```json
[
  {
    "position": 1,
    "url": "https://poshmark.com/listing/Bod-Christensen-Light-Tan-Cream-Suede-Leather-Jacket-coat-Long-Womens-Medium-68c050e4006e4318df6c6dce"
  },
  {
    "position": 2,
    "url": "https://poshmark.com/listing/NWT-Alice-Olivia-New-..."
  }
]
```

No product details like:

- ❌ Title
- ❌ Price
- ❌ Images
- ❌ Brand
- ❌ Description
- ❌ Size/Condition

## Solution: Two-Step Process

### Step 1: Get URLs from Poshmark API

```typescript
const response = await poshmarkApi.searchProducts('leather jacket', 30);
// Returns array of URLs only
```

### Step 2: Scrape URLs with ScrapingBee

```typescript
const urlsToScrape = [
  { url: 'https://poshmark.com/listing/...' },
  { url: 'https://poshmark.com/listing/...' },
  // ... 30 URLs
];

const scrapedProducts = await scrapingBee.scrapeMultipleUrls(urlsToScrape, 3);
// Returns full product data with title, price, image, etc.
```

## Flow Diagram

```
User searches "leather jacket"
    ↓
1. Poshmark API Request
   GET https://poshmark-api.p.rapidapi.com/search?query=leather+jacket
    ↓
2. API Returns 30-50 URLs
   [
     { position: 1, url: "https://poshmark.com/listing/..." },
     { position: 2, url: "https://poshmark.com/listing/..." },
     ...
   ]
    ↓
3. Auto-Detection
   ✅ Checks if response has only URLs (no title/price/image)
    ↓
4. ScrapingBee Batch Scraping (3 concurrent)
   🐝 Batch 1: URLs 1-3 → Scrape → Extract data
   🐝 Batch 2: URLs 4-6 → Scrape → Extract data
   🐝 Batch 3: URLs 7-9 → Scrape → Extract data
   ... continue for all 30 URLs
    ↓
5. Extract Product Data
   For each scraped page:
   - Title: from h1[data-vv-name="title"] or meta[og:title]
   - Price: from .listing-price__current or meta[product:price:amount]
   - Image: from img[data-test="listing-image"] or meta[og:image]
   - Brand: from listing brand field or extracted from title
   - Description: from listing description
   - Size: from listing size field
   - Condition: from listing condition field
    ↓
6. Return Formatted Products
   [
     {
       name: "Leather Jacket by Gucci",
       price: 450,
       image: "https://...",
       brand: "Gucci",
       link: "https://poshmark.com/listing/...",
       description: "Beautiful leather jacket...",
       source: "poshmark"
     },
     ...
   ]
```

## Code Implementation

### Auto-Detection Logic

```typescript
// Check if API only returned URLs without product data
const hasOnlyUrls = poshmarkItems.length > 0 &&
  poshmarkItems[0].url &&
  !poshmarkItems[0].title &&
  !poshmarkItems[0].price &&
  !poshmarkItems[0].image;

if (hasOnlyUrls) {
  // Trigger ScrapingBee flow
  const scrapedProducts = await scrapingBee.scrapeMultipleUrls(...);
  return scrapedProducts;
}
```

### Poshmark-Specific Selectors

```typescript
const extractRules = {
  title: {
    selector: 'h1[data-vv-name="title"], meta[property="og:title"]',
    type: 'text',
    output: '@content || text',
  },
  price: {
    selector:
      '.listing-price__current, [data-test="listing-price"], meta[property="product:price:amount"]',
    type: 'text',
    output: '@content || text',
  },
  image: {
    selector:
      'img[data-test="listing-image"], .listing__image img, meta[property="og:image"]',
    type: 'attribute',
    output: '@src || @content',
  },
  // ... more selectors
};
```

## Expected Console Output

```bash
🔍 Poshmark: Extracted 49 items from response
📋 First Poshmark item keys: [ 'position', 'url' ]
🐝 Poshmark API returned only URLs, using ScrapingBee to get product details...
🐝 ScrapingBee: Scraping 30 URLs...
🐝 ScrapingBee: Scraping https://poshmark.com/listing/...
✅ ScrapingBee: Scraped product: Leather Jacket - $45
🐝 ScrapingBee: Scraping https://poshmark.com/listing/...
✅ ScrapingBee: Scraped product: Designer Leather Jacket - $350
...
✅ ScrapingBee: Successfully scraped 28/30 products
✅ Poshmark: Scraped 28 products via ScrapingBee
✅ Poshmark: Sending 28 products to frontend
✅ Streamed 28 poshmark products
```

## Performance

### Timing

- **Poshmark API:** ~1-2 seconds
- **ScrapingBee (30 URLs, 3 concurrent):** ~15-25 seconds
- **Total:** ~17-27 seconds

### Concurrency Settings

```typescript
const scrapedResponse = await this.scrapingbee.scrapeMultipleUrls(
  urlsToScrape,
  3 // Max 3 concurrent scrapes - adjust based on plan
);
```

**Recommended concurrency:**

- Free tier: 2-3 concurrent
- Basic plan: 5 concurrent
- Pro plan: 10+ concurrent

## Cost Analysis

### Per Search (30 Poshmark URLs)

**RapidAPI (Poshmark):**

- Free tier: 100 requests/month
- Cost: Included in subscription

**ScrapingBee:**

- 30 URLs × 5 credits avg = 150 credits per search
- Free tier: 1,000 credits = ~6 searches
- Basic plan ($49/month, 150K credits) = ~1,000 searches

**Total cost per search:** ~$0.05 (ScrapingBee only)

### Monthly Costs (100 fashion searches)

| Service                              | Cost                   |
| ------------------------------------ | ---------------------- |
| Poshmark API (RapidAPI)              | Included               |
| ScrapingBee (30 URLs × 100 searches) | $49/month (Basic plan) |
| **Total**                            | **$49/month**          |

## Error Handling

### Poshmark API Fails

```typescript
if (!response.success) {
  console.warn('⚠️ Poshmark API failed:', response.error);
  return { success: false, error: response.error };
}
```

### ScrapingBee Fails

```typescript
if (!scrapedResponse.success) {
  console.warn('⚠️ ScrapingBee failed for Poshmark URLs');
  return { success: false, error: 'Failed to scrape Poshmark URLs' };
}
```

### Partial Success

ScrapingBee returns successfully scraped products even if some fail:

```typescript
// If 28 out of 30 URLs succeed:
console.log('✅ ScrapingBee: Successfully scraped 28/30 products');
// Still returns the 28 valid products
```

## Benefits

✅ **Works with URL-only API** - No need for different Poshmark API  
✅ **Fresh Data** - Scrapes live product pages  
✅ **Complete Details** - Gets all product information  
✅ **Handles Failures** - Gracefully handles individual scrape failures  
✅ **Automatic** - No manual intervention needed  
✅ **Reusable** - Same ScrapingBee instance used for fashion URLs

## Environment Variables Required

```bash
# RapidAPI Key (for Poshmark API)
RAPIDAPI_KEY=your-rapidapi-key

# ScrapingBee API Key (for scraping Poshmark pages)
SCRAPINGBEE_API_KEY=your-scrapingbee-key
```

## Testing

```bash
# 1. Start dev server
npm run dev

# 2. Search for fashion item
# Make POST request to /api/products/search-stream
{
  "query": "leather jacket",
  "limit": 90
}

# 3. Watch console logs
# Should see:
# - Poshmark API returns URLs
# - ScrapingBee scrapes URLs
# - Products returned with full data
```

## Fallback Strategy

If ScrapingBee is unavailable or fails:

1. ❌ ScrapingBee scraping fails
2. ⚠️ Log warning: "ScrapingBee failed for Poshmark URLs"
3. 🔄 Continue with other APIs (SerpAPI, Farfetch)
4. ✅ User still gets products from other sources

## Comparison: Before vs After

### Before (URL-only API)

```
✅ Poshmark: Sending 0 products to frontend
⚠️ poshmark API unavailable: No Poshmark items found with valid images and links
```

### After (With ScrapingBee)

```
🐝 Poshmark API returned only URLs, using ScrapingBee to get product details...
✅ ScrapingBee: Successfully scraped 28/30 products
✅ Poshmark: Sending 28 products to frontend
✅ Streamed 28 poshmark products
```

## Next Steps

1. ✅ Poshmark API configured
2. ✅ ScrapingBee integrated
3. ✅ Auto-detection implemented
4. ✅ Poshmark-specific selectors added
5. 🔄 Test with real searches
6. 📊 Monitor ScrapingBee credit usage
7. ⚙️ Adjust concurrency based on performance/cost
