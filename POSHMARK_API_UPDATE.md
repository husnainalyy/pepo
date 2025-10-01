# Poshmark API Configuration Update

## Updated to Correct API Endpoint + ScrapingBee Integration

The Poshmark integration has been updated to use the correct RapidAPI endpoint. Additionally, when the API only returns URLs (without product details), we automatically use **ScrapingBee** to scrape the product pages.

## Changes Made

### 1. Correct Hostname

```typescript
// OLD: https://poshmark.p.rapidapi.com
// NEW: https://poshmark-api.p.rapidapi.com
```

### 2. Correct API Key

Now uses the **shared RapidAPI key** instead of a separate Poshmark key:

```bash
# In your .env.local file:
RAPIDAPI_KEY=1c7ceafa4emsh5a360956221a77bp1ab989jsn728310b9563a
```

### 3. Correct Headers

```typescript
{
  'x-rapidapi-key': 'YOUR_RAPIDAPI_KEY',
  'x-rapidapi-host': 'poshmark-api.p.rapidapi.com'
}
```

## API Endpoint Details

**Base URL:** `https://poshmark-api.p.rapidapi.com`

**Search Endpoint:** `/search`

### Query Parameters

| Parameter    | Required    | Description          | Example Values                                                                                                                                                   |
| ------------ | ----------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `query`      | ✅ Yes      | Search term          | `t-shirt`, `leather jacket`                                                                                                                                      |
| `color`      | ❌ Optional | Filter by color      | `Black`, `Blue`, `White`, `Pink`, `Gray`, `Red`, `Green`, `Brown`, `Cream`, `Tan`, `Gold`, `Silver`, `Purple`, `Orange`, `Yellow`                                |
| `department` | ❌ Optional | Filter by department | `Women`, `Men`, `Kids`, `Home`, `Electronics`, `Pets`, `Women-Makeup`, `Men-Bags-Backpacks`                                                                      |
| `sort_by`    | ❌ Optional | Sort results         | `added_desc` (Just In), `price_desc` (High to Low), `price_asc` (Low to High), `price_drop` (Recently Dropped), `like_count` (Likes), `relevance_v2` (Relevance) |
| `price`      | ❌ Optional | Under price          | Any number                                                                                                                                                       |

## Current Implementation

The integration currently uses:

```typescript
const searchParams = new URLSearchParams({
  query: query,
  sort_by: 'relevance_v2', // Sort by relevance for best results
});
```

## Example Request

### Using Node.js (as provided)

```javascript
const http = require('https');

const options = {
  method: 'GET',
  hostname: 'poshmark-api.p.rapidapi.com',
  port: null,
  path: '/search?query=t-shirt',
  headers: {
    'x-rapidapi-key': '1c7ceafa4emsh5a360956221a77bp1ab989jsn728310b9563a',
    'x-rapidapi-host': 'poshmark-api.p.rapidapi.com',
  },
};

const req = http.request(options, function (res) {
  const chunks = [];

  res.on('data', function (chunk) {
    chunks.push(chunk);
  });

  res.on('end', function () {
    const body = Buffer.concat(chunks);
    console.log(body.toString());
  });
});

req.end();
```

### Using cURL

```bash
curl --request GET \
  --url 'https://poshmark-api.p.rapidapi.com/search?query=t-shirt&sort_by=relevance_v2' \
  --header 'x-rapidapi-host: poshmark-api.p.rapidapi.com' \
  --header 'x-rapidapi-key: YOUR_RAPIDAPI_KEY'
```

## Response Format

The API returns an array of product objects with fields like:

```json
[
  {
    "id": "product_id",
    "title": "Product Title",
    "price": 25.99,
    "image": "https://...",
    "link": "https://poshmark.com/listing/...",
    "brand": "Brand Name",
    "size": "M",
    "condition": "New",
    "creator": "seller_username",
    "department": "Women"
  }
]
```

## Two-Step Process

### Step 1: Poshmark API (Get URLs)

The RapidAPI Poshmark endpoint returns:

```json
[
  {
    "position": 1,
    "url": "https://poshmark.com/listing/..."
  }
]
```

### Step 2: ScrapingBee (Get Product Details)

When we detect that the API only returned URLs, we automatically:

1. Extract all the Poshmark product URLs
2. Use **ScrapingBee** to scrape each URL (3 concurrent requests)
3. Extract: title, price, image, brand, description, size, condition
4. Return fully populated product data

## Integration Features

The updated integration:

- ✅ Uses correct hostname: `poshmark-api.p.rapidapi.com`
- ✅ Uses shared `RAPIDAPI_KEY` environment variable
- ✅ Sorts by relevance for best results
- ✅ **Auto-detects URL-only responses** and triggers ScrapingBee
- ✅ **Scrapes Poshmark pages** with optimized selectors
- ✅ Handles both full API responses and URL-only responses
- ✅ Extracts price, images, brand, size, condition from scraped pages
- ✅ Processes 3 concurrent scrapes for better performance
- ✅ Provides helpful error messages

## Environment Setup

Add to your `.env.local`:

```bash
# RapidAPI Key (shared across multiple APIs)
RAPIDAPI_KEY=1c7ceafa4emsh5a360956221a77bp1ab989jsn728310b9563a
```

**Note:** The same `RAPIDAPI_KEY` is used for:

- Poshmark API
- eBay API
- Farfetch API
- Target API
- Sephora API
- Rainforest (Amazon) API

## Testing

Test the Poshmark integration:

```bash
# Start dev server
npm run dev

# Make a fashion search request
curl -X POST http://localhost:3000/api/products/search-stream \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"query": "leather jacket", "limit": 90}'
```

Expected console output:

```
🔍 Poshmark: Searching for "leather jacket"
✅ Poshmark: Sending 20 products to frontend
✅ Streamed 20 poshmark products
```

## Advanced Usage

### Filter by Color

You can extend the integration to support color filtering:

```typescript
const searchParams = new URLSearchParams({
  query: query,
  sort_by: 'relevance_v2',
  color: 'Black', // Optional color filter
});
```

### Filter by Department

```typescript
const searchParams = new URLSearchParams({
  query: query,
  sort_by: 'relevance_v2',
  department: 'Women', // Optional department filter
});
```

### Sort by Price

```typescript
const searchParams = new URLSearchParams({
  query: query,
  sort_by: 'price_asc', // Low to high
  // or: 'price_desc' for high to low
});
```

## Troubleshooting

### Error: "Poshmark API request failed: Access forbidden"

**Solution:** Check that your RapidAPI key is correct and you have an active subscription to the Poshmark API.

### Error: "No Poshmark items found"

**Possible causes:**

1. The search query returned no results
2. The API response format changed
3. All products were filtered out (missing images/links)

**Solution:** Check the API response in console logs and adjust the data extraction logic if needed.

### API Subscription

Subscribe to the Poshmark API on RapidAPI:
https://rapidapi.com/marketplace/poshmark-api

## Benefits of Updated Integration

✅ **Correct Endpoint** - Now using the right API hostname  
✅ **Better Performance** - Proper API calls with correct headers  
✅ **Flexible Sorting** - Can sort by relevance, price, likes, etc.  
✅ **Department Filtering** - Can filter by Women, Men, Kids, etc.  
✅ **Color Filtering** - Can filter by specific colors  
✅ **Shared API Key** - Uses the same RapidAPI key as other services

## Next Steps

1. ✅ Updated hostname to `poshmark-api.p.rapidapi.com`
2. ✅ Changed to use `RAPIDAPI_KEY` environment variable
3. ✅ Added relevance sorting
4. ✅ Improved data extraction for multiple formats
5. ⏭️ Test with real searches
6. ⏭️ Optionally add color/department filters based on user needs
