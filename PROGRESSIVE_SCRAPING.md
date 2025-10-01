# Progressive Scraping - Poshmark Products

## Problem

Previously, when searching for fashion items, **Poshmark products took 20-30 seconds** to appear because:

1. Get 30 URLs from Poshmark API (~1 sec)
2. Scrape ALL 30 URLs with ScrapingBee (~20-30 sec)
3. Wait for everything to complete
4. Show all products at once

**User Experience:** Long wait with no feedback, then sudden flood of products.

## Solution: Progressive Batch Scraping

Now products appear **in real-time** as they're scraped:

1. Get 30 URLs from Poshmark API (~1 sec)
2. Scrape in batches of 3
3. **Stream each batch immediately to frontend**
4. Continue with next batch
5. Products appear progressively every 2-3 seconds

**User Experience:** Products appear quickly and continuously - much better!

---

## Implementation

### Flow Diagram

```
User searches "leather jacket"
    ↓
1. Poshmark API → Get 30 URLs (~1 sec)
    ↓
2. Batch 1: Scrape URLs 1-3 (~2-3 sec)
   → Stream 3 products to frontend immediately ✨
    ↓
3. Batch 2: Scrape URLs 4-6 (~2-3 sec)
   → Stream 3 more products to frontend ✨
    ↓
4. Batch 3: Scrape URLs 7-9 (~2-3 sec)
   → Stream 3 more products to frontend ✨
    ↓
... continue for all 10 batches ...
    ↓
Total: ~25-30 seconds, but products start appearing after 3 seconds!
```

### Code Architecture

#### 1. New Method: `getPoshmarkUrls()`

```typescript
// src/services/integrations/poshmark.ts

async getPoshmarkUrls(query: string, limit = 30): Promise<ApiResponse<Array<{ url: string }>>> {
  // Call Poshmark API
  // Extract just the URLs (no scraping yet)
  // Return array of { url: "https://poshmark.com/listing/..." }
}
```

#### 2. Progressive Scraping in Route

```typescript
// src/app/api/products/search-stream/route.ts

case 'poshmark':
  // Get URLs from Poshmark API
  const urlsResponse = await poshmark.getPoshmarkUrls(query, 30);

  const batchSize = 3;

  // Scrape in batches
  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);

    // Scrape this batch (3 URLs concurrently)
    const products = await scrapingbee.scrapeMultipleUrls(batch, 3);

    // Stream immediately to frontend
    controller.enqueue(JSON.stringify({
      type: 'products',
      source: 'poshmark',
      products: products,
      batch: batchNumber,
      totalBatches: 10
    }));

    // Small delay before next batch
    await sleep(500ms);
  }
```

---

## User Experience Timeline

### Before (All at Once):

```
0s:  Search starts
1s:  [waiting...]
5s:  [waiting...]
10s: [waiting...]
15s: [waiting...]
20s: [waiting...]
25s: [waiting...]
30s: 💥 All 30 products appear at once!
```

### After (Progressive):

```
0s:  Search starts
1s:  Getting URLs...
3s:  ✨ 3 products appear (Batch 1)
5s:  ✨ 3 more products (Batch 2)
7s:  ✨ 3 more products (Batch 3)
9s:  ✨ 3 more products (Batch 4)
11s: ✨ 3 more products (Batch 5)
13s: ✨ 3 more products (Batch 6)
15s: ✨ 3 more products (Batch 7)
17s: ✨ 3 more products (Batch 8)
19s: ✨ 3 more products (Batch 9)
21s: ✨ 3 more products (Batch 10)
```

**User sees first products in 3 seconds instead of 30!** 🎉

---

## Frontend Integration

The frontend receives products in batches via Server-Sent Events (SSE):

```javascript
const eventSource = new EventSource('/api/products/search-stream');

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === 'products') {
    console.log(`Received batch ${data.batch}/${data.totalBatches}`);
    console.log(`Source: ${data.source}`);
    console.log(`Products:`, data.products);

    // Add products to UI immediately
    displayProducts(data.products);
  }
};
```

### Expected Events:

```javascript
// Event 1 - SerpAPI (comes first, already cached)
{ type: 'products', source: 'serpapi', products: [15 items], count: 15 }

// Event 2 - Farfetch (comes second, API is fast)
{ type: 'products', source: 'farfetch', products: [20 items], count: 20 }

// Event 3 - Poshmark Batch 1 (first scraped batch)
{
  type: 'products',
  source: 'poshmark',
  products: [3 items],
  count: 3,
  batch: 1,
  totalBatches: 10
}

// Event 4 - Poshmark Batch 2
{
  type: 'products',
  source: 'poshmark',
  products: [3 items],
  count: 3,
  batch: 2,
  totalBatches: 10
}

// ... Events 5-12 (remaining Poshmark batches)

// Event 13 - Complete
{ type: 'complete', message: 'Search completed' }
```

---

## Configuration

### Batch Size

Change the batch size in `search-stream/route.ts`:

```typescript
const batchSize = 3; // Change to 5, 10, etc.
```

**Recommendations:**

- **3-5:** Best for UX (products appear frequently)
- **10:** Faster overall, but longer gaps between batches
- **30:** No progressive loading (original behavior)

### Delay Between Batches

```typescript
await new Promise((resolve) => setTimeout(resolve, 500)); // 500ms delay
```

**Recommendations:**

- **0ms:** No delay, scrape as fast as possible
- **500ms:** Recommended - prevents ScrapingBee rate limits
- **1000ms:** Conservative, very safe

---

## Performance Comparison

### Metrics (30 Poshmark Products):

| Metric                    | Before  | After   | Improvement       |
| ------------------------- | ------- | ------- | ----------------- |
| **Time to First Product** | 30s     | 3s      | **10x faster** ⚡ |
| **Time to 10 Products**   | 30s     | 9s      | **3.3x faster**   |
| **Time to All Products**  | 30s     | 30s     | Same              |
| **User Perceived Speed**  | Slow 😴 | Fast 🚀 | **Much better!**  |

### ScrapingBee API Calls

- **Before:** 30 URLs in 10 batches of 3 (same)
- **After:** 30 URLs in 10 batches of 3 (same)
- **No change in API usage or cost** 💰

---

## Console Output Example

```bash
🧠 Analyzing search query: "leather jacket"
🎯 Search Strategy: fashion - 90 products

# Other APIs start immediately
✅ SerpAPI: Sending 15 products
✅ Farfetch: Sending 20 products

# Poshmark progressive scraping
🔍 Poshmark: Starting progressive scraping...
✅ Poshmark API: Got 30 URLs
🐝 Poshmark: Scraping 30 URLs in batches of 3...

🐝 Batch 1: Scraping 3 products...
✅ ScrapingBee: Scraped product: Leather Jacket - $45
✅ ScrapingBee: Scraped product: Vintage Jacket - $120
✅ ScrapingBee: Scraped product: Designer Jacket - $350
✅ Poshmark Batch 1: Sending 3 products

🐝 Batch 2: Scraping 3 products...
✅ ScrapingBee: Scraped product: Black Jacket - $65
✅ ScrapingBee: Scraped product: Brown Jacket - $80
✅ ScrapingBee: Scraped product: Suede Jacket - $95
✅ Poshmark Batch 2: Sending 3 products

... continues for all 10 batches ...

✅ Poshmark: Completed all batches - 28 total products
💾 Saved search history: 63 products total
```

---

## Error Handling

### Batch Failure

If a batch fails to scrape:

- ✅ Continue to next batch
- ✅ Stream successful products
- ⚠️ Log error for failed batch
- ✅ Return partial results

```typescript
if (batchResponse.success && batchResponse.data.length > 0) {
  // Stream successful products
} else {
  console.warn(`⚠️ Batch ${batchNum} failed, continuing...`);
  // Continue to next batch
}
```

### Complete Failure

If all batches fail:

```typescript
if (allProducts.length === 0) {
  return {
    success: false,
    error: 'Failed to scrape any Poshmark products',
  };
}
```

---

## Benefits

✅ **Much Better UX** - Products appear immediately, not after 30 seconds  
✅ **Feels Faster** - Users see results in 3 seconds vs 30  
✅ **No Extra Cost** - Same number of API calls  
✅ **Better Error Tolerance** - Failed batches don't block successful ones  
✅ **Scalable** - Can easily adjust batch size  
✅ **Real-time Feedback** - Users know scraping is in progress

## Trade-offs

⚠️ **Slightly More Complex** - Code is more intricate  
⚠️ **Batch Overhead** - Small delays between batches (500ms × 10 = 5s total)  
ℹ️ **Same Total Time** - Overall scraping time unchanged (but feels faster!)

---

## Future Improvements

### 1. Show Progress Indicator

```javascript
{
  type: 'progress',
  source: 'poshmark',
  current: 3,
  total: 30,
  percentage: 10
}
```

### 2. Adaptive Batch Size

```typescript
// Increase batch size if ScrapingBee is fast
if (avgBatchTime < 2000) {
  batchSize = 5;
}
```

### 3. Priority Scraping

```typescript
// Scrape highest-quality URLs first
urls.sort((a, b) => qualityScore(b) - qualityScore(a));
```

### 4. Parallel Source Streaming

Currently:

- SerpAPI → completes, streams all
- Farfetch → completes, streams all
- Poshmark → streams progressively

Could improve:

- All sources stream progressively
- Products from all sources mixed together

---

## Testing

```bash
# 1. Start dev server
npm run dev

# 2. Make search request
curl -X POST http://localhost:3000/api/products/search-stream \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"query": "leather jacket", "limit": 90}'

# 3. Watch console logs
# Should see:
# - Poshmark API gets 30 URLs
# - Batch 1 scrapes and streams (3 products)
# - Batch 2 scrapes and streams (3 products)
# - ... etc
```

---

## Summary

Progressive scraping transforms the Poshmark product loading experience:

**Before:** 😴 Wait 30 seconds → See 30 products  
**After:** 🚀 See 3 products every 2 seconds for 30 seconds

Same total time, **10x better perceived performance!** ✨
