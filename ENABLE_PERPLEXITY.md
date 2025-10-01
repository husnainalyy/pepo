# How to Enable Perplexity for Fashion Searches

## Current Status

Perplexity is **configured** but **NOT running** because the API key is missing.

## Quick Fix

Add this to your `.env.local` file:

```bash
# Perplexity AI API Key
PERPLEXITY_API_KEY=pplx-your-api-key-here
```

---

## Get Your Perplexity API Key

### Step 1: Sign Up

1. Go to: https://www.perplexity.ai/
2. Sign up or log in

### Step 2: Get API Key

1. Navigate to: https://www.perplexity.ai/settings/api
2. Create a new API key
3. Copy the key (starts with `pplx-`)

### Step 3: Add to .env.local

```bash
PERPLEXITY_API_KEY=pplx-xxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Step 4: Restart Server

```bash
# Stop the server (Ctrl+C)
# Restart
npm run dev
```

---

## What Perplexity Does

For **fashion searches**, Perplexity:

1. Gets 30 product URLs
2. Categorizes them by price tier:
   - 10 Luxury URLs (Gucci, Prada, etc.)
   - 10 Normal URLs (Zara, H&M, etc.)
   - 10 Cheap URLs (Forever 21, SHEIN, etc.)
3. ScrapingBee scrapes all URLs
4. Returns 30 products with price categories

---

## Without Perplexity (Current)

Your current fashion search:

- ✅ SerpAPI: 15 products (brand-specific)
- ✅ Poshmark: 28-30 products (progressive scraping)
- ✅ Farfetch: 20 products
- ❌ Perplexity: 0 products (not configured)
- **Total: ~63-65 products**

## With Perplexity (Enabled)

After adding the API key:

- ✅ SerpAPI: 15 products (brand-specific)
- ✅ Poshmark: 28-30 products (progressive scraping)
- ✅ Farfetch: 20 products
- ✅ **Perplexity: 30 products** (categorized URLs)
- **Total: ~93-95 products** 🎉

---

## Pricing

**Perplexity AI:**

- Model: `llama-3.1-sonar-large-128k-online`
- Cost: ~$0.001 per request
- Each fashion search = 1 request
- **100 searches = $0.10/month**

Very cheap! Much cheaper than ScrapingBee.

---

## Testing

After adding the API key, search for "leather jacket":

### Expected Console Output:

```bash
🔮 Perplexity: Starting...
🔮 Perplexity: Getting categorized URLs for "leather jacket"
✅ Perplexity: Got 30 URLs (10 luxury, 10 normal, 10 cheap)
🔮 Perplexity: Got 30 URLs, now scraping with ScrapingBee...
🐝 ScrapingBee: Scraping 30 URLs...
✅ ScrapingBee: Successfully scraped 28/30 products
✅ Streamed 28 perplexity+scrapingbee products
```

### Current Output (Without API Key):

```bash
⚠️ Perplexity API: API key not configured - skipping Perplexity search
⚠️ Add PERPLEXITY_API_KEY to .env.local to enable Perplexity
```

---

## Alternative: Disable Perplexity

If you don't want to use Perplexity, you can disable it in `src/services/searchCategorization.ts`:

```typescript
{
  api: 'perplexity',
  enabled: false,  // Change to false
  productCount: 0, // Change to 0
  priority: 0,
  reasoning: 'Perplexity disabled',
}
```

But you'll miss out on 30 additional categorized products!

---

## Why Perplexity is Useful

### Without Perplexity:

- SerpAPI searches brands, but limited to Google Shopping inventory
- Poshmark only has second-hand items
- Farfetch only has luxury items

### With Perplexity:

- ✅ Gets URLs from ANY website (not just shopping sites)
- ✅ Finds niche boutiques and direct brand websites
- ✅ Better diversity of products
- ✅ Categorized by price tier automatically
- ✅ Fresh, current inventory

---

## Summary

**To Enable Perplexity:**

1. Get API key: https://www.perplexity.ai/settings/api
2. Add to `.env.local`: `PERPLEXITY_API_KEY=pplx-xxx`
3. Restart server
4. Search for fashion item
5. See 30 more products! 🎉

**Cost:** Only ~$0.10 per 100 searches

**Benefit:** +30 categorized products per fashion search
