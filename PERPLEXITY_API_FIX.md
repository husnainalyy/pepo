# Perplexity API Fix - Using Search API Instead of Chat API

## Problem

Your Perplexity API key (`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`) works with the **Search API**, but our code was trying to use the **Chat Completions API**.

## Solution

Updated `src/services/integrations/perplexity.ts` to use the correct `/search` endpoint instead of `/chat/completions`.

## What Changed

### Before (Chat API - WRONG)

```typescript
const response = await this.makeRequest('/chat/completions', {
  method: 'POST',
  data: {
    model: 'llama-3.1-sonar-large-128k-online',
    messages: [...]
  }
});
```

### After (Search API - CORRECT)

```typescript
const response = await this.makeRequest('/search', {
  method: 'POST',
  data: {
    query: query,
    max_results: maxResults,
    max_tokens_per_page: 1024,
  },
});
```

## How It Works Now

1. **For Luxury Products**: Searches for `"leather jacket luxury designer brands Gucci Prada Louis Vuitton"`
2. **For Normal Products**: Searches for `"leather jacket Zara H&M Mango mid-range brands"`
3. **For Cheap Products**: Searches for `"leather jacket affordable budget Forever 21 SHEIN"`

Each search returns **10 URLs** with:

- Product URL
- Title
- Snippet (description)
- Brand (extracted from text)
- Estimated price (if found in snippet)

## Update Your .env.local

Add this to your `.env.local` file:

```bash
# Perplexity Search API
PERPLEXITY_API_KEY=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
```

## Test It

1. **Restart your server** (Ctrl+C, then `npm run dev`)
2. **Search for "leather jacket"**
3. **Expected output**:

```bash
🔮 Perplexity: Searching for "leather jacket" products...
🔍 Perplexity Search: "leather jacket luxury designer brands Gucci Prada Louis Vuitton"
✅ Perplexity: Found 10 results for "leather jacket luxury designer brands..."
🔍 Perplexity Search: "leather jacket Zara H&M Mango mid-range brands"
✅ Perplexity: Found 10 results for "leather jacket Zara H&M Mango..."
🔍 Perplexity Search: "leather jacket affordable budget Forever 21 SHEIN"
✅ Perplexity: Found 10 results for "leather jacket affordable budget..."
✅ Perplexity: Got 30 total URLs (10 luxury, 10 normal, 10 cheap)
🐝 ScrapingBee: Scraping 30 URLs...
```

## Benefits

- ✅ Uses the correct API endpoint
- ✅ Gets REAL product URLs from actual retailers
- ✅ No AI hallucination - all URLs are real
- ✅ Faster response time
- ✅ More accurate categorization

## Next Steps

After updating `.env.local`, run:

```bash
npm run dev
```

Then search for any fashion item to test!
