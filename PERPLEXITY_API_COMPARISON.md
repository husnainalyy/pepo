# 🎯 Quick Reference: Perplexity Search API vs Chat API

## The Critical Difference

### ❌ Chat API (What We Were Using - WRONG)

```typescript
// This generates fake URLs based on training data
POST https://api.perplexity.ai/chat/completions
{
  "model": "sonar-pro",
  "messages": [...]
}
// Returns: AI-generated text with hallucinated URLs
```

### ✅ Search API (What We're Using Now - CORRECT)

```typescript
// This searches the actual web and returns real URLs
POST https://api.perplexity.ai/search
{
  "query": "black leather jacket Gucci",
  "max_results": 10
}
// Returns: Real URLs from web search index
```

---

## Implementation

### Old Code (Generating Fake URLs)

```typescript
// ❌ WRONG - This hallucinates URLs
const response = await axios.post('/chat/completions', {
  model: 'sonar-pro',
  messages: [{ role: 'user', content: 'Find product URLs...' }],
});

const urls = response.data.choices[0].message.content.match(/https?:\/\/.../g);
// These URLs are FAKE - made up by the AI!
```

### New Code (Finding Real URLs)

```typescript
// ✅ CORRECT - This finds real URLs
import Perplexity from '@perplexity-ai/perplexity_ai';

const client = new Perplexity({ apiKey: process.env.PERPLEXITY_API_KEY });

const searchResponse = await client.search.create({
  query: 'buy black leather jacket Gucci Prada',
  max_results: 10,
  max_tokens_per_page: 1024,
  country: 'US',
});

// These URLs are REAL - from actual web search!
const realUrls = searchResponse.results.map((r) => r.url);
```

---

## Key Parameters

### Search API Parameters

```typescript
{
  query: string,              // Search query
  max_results: 1-20,          // Number of results (default: 10)
  max_tokens_per_page: number, // Content extraction depth (default: 1024)
  country?: string            // ISO country code (e.g., 'US', 'GB')
}
```

### Response Structure

```typescript
{
  results: [
    {
      title: string,      // Page title
      url: string,        // Real URL
      snippet: string,    // Extracted content
      date?: string,      // Publication date
      last_updated?: string
    }
  ],
  id: string // Search ID
}
```

---

## Why This Matters

| Issue        | Chat API       | Search API     |
| ------------ | -------------- | -------------- |
| URL Source   | AI imagination | Real web index |
| URL Validity | Fake (404s)    | Real pages     |
| Data Quality | Hallucinated   | Actual content |
| Timeout      | 120s           | 30s            |
| Reliability  | Unpredictable  | Consistent     |

---

## Testing

### Check if it's working:

```bash
npm run dev
# Search for: "black leather jacket"
```

### Look for these logs:

```
✅ Perplexity Search API: "Find 10 specific product pages..."
✅ Perplexity Search: Found 10 real web results
📋 Sample results:
  - Gucci Black Leather Jacket: https://www.gucci.com/us/en/pr/...
```

### Not these (old system):

```
❌ Perplexity: Received response content
❌ Perplexity: Found 10 URLs in response
❌ ScrapingBee: Failed to scrape ... HTTP 404: NOT FOUND
```

---

## API Comparison

### Chat API (Sonar Pro)

- **Purpose**: Conversational AI with web knowledge
- **Use Case**: Answering questions, generating content
- **URL Generation**: Hallucinates URLs based on patterns
- **Cost**: Per token
- **Result**: ❌ Fake URLs

### Search API

- **Purpose**: Web search with ranked results
- **Use Case**: Finding real web pages
- **URL Source**: Live web search index
- **Cost**: Per search
- **Result**: ✅ Real URLs

---

## Documentation Links

- [Search API Docs](https://docs.perplexity.ai/api-reference/search)
- [Search API SDK](https://docs.perplexity.ai/guides/perplexity-sdk)
- [Search API Playground](https://perplexity.ai/account/api/playground/search)

---

## Summary

**Problem**: Chat API generates fake URLs → 404 errors → no product data

**Solution**: Search API finds real URLs → successful scraping → accurate data

**Result**: Perplexity now delivers real, working product links! ✅
