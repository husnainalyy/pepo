# 🎯 PERPLEXITY SONAR - SPECIFIC PRODUCT QUERIES

## ✅ API Working, But Getting Category Pages

The Sonar API is now working (no more 400 errors), but it's returning **category pages** instead of **product pages**:

```
❌ https://www.zara.com/us/en/woman-outerwear-leather-l1193.html (category -l1193)
❌ https://www.walmart.com/c/kp/black-leather-jackets (keyword page /c/kp/)
❌ https://www.asos.com/us/women/sale/jackets-coats/leather-jackets/cat/ (category /cat/)
```

Only 1 out of 20 URLs was a product page!

---

## 🔧 The Fix: Ultra-Specific Queries

Changed from vague to **VERY SPECIFIC** queries that explicitly describe what we want:

### Before (Too Vague)

```typescript
const query =
  'Find specific product pages to buy black leather jacket with prices, images, and purchase links. Include exact product names and prices.';
```

**Problem:** Sonar interprets this as "find pages about black leather jackets" → returns category pages

### After (Ultra-Specific)

**Luxury:**

```typescript
'Show me 10 individual black leather jacket product pages from Gucci, Prada, Louis Vuitton, Chanel, or Dior that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /pr/women/item-p-123456 or /product/item-12345), NOT category pages or collection pages. Include the exact price and product name for each item.';
```

**Mid-Range:**

```typescript
'Show me 10 individual black leather jacket product pages from Zara, H&M, ASOS, Mango, or Urban Outfitters that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /productpage.123456.html or /p-item-12345 or /prd/12345), NOT category pages (/cat/, /l1234.html) or listing pages. Include the exact price and product name for each item.';
```

**Budget:**

```typescript
'Show me 10 individual black leather jacket product pages from SHEIN, Forever 21, Boohoo, Target, or Walmart that I can buy right now. Each result must be a specific product with its own product ID in the URL (like /p-12345678.html or /ip/item-name/12345 or /products/12345), NOT keyword search pages (/c/kp/) or browse pages (/browse/). Include the exact price and product name for each item.';
```

**Key Phrases:**

- ✅ "Show me 10 **individual** [item] **product pages**"
- ✅ "**specific product with its own product ID in the URL**"
- ✅ "**NOT category pages** or **listing pages**"
- ✅ Gives examples of valid URL patterns: `/pr/women/item-p-123456`
- ✅ Gives examples of invalid patterns: `/cat/`, `/l1234.html`, `/c/kp/`

---

## 🛡️ Enhanced Filtering

### Added Walmart Product Pattern

```typescript
/\/ip\/[^\/]+\/\d{8,}/; // Walmart: /ip/product-name/123456789
```

Now recognizes:

- ✅ `https://www.walmart.com/ip/Leather-Jacket/257742010`

But the previous URL failed because:

- ❌ `https://www.walmart.com/ip/NomiLeather-lambskin.../257742010` - Has `/cat-1983` in path

### Added More Category Indicators

```typescript
('/c/kp/', // Walmart keyword pages: /c/kp/black-leather-jackets
  '/c/women/', // Category paths
  '/browse/', // Browse pages
  'material=', // Filter parameters: ?material=Leather
  '/cat/', // ASOS category pages: /leather-jackets/cat/
  '/sale/'); // Sale category pages
```

### Added More Category Patterns

```typescript
(/\/c\/kp\//, // Walmart: /c/kp/...
  /\/browse\//, // Browse pages
  /\/cat\/?$/); // Ends with /cat/ or /cat
```

---

## 🧪 Test Now

```bash
npm run dev
```

Search for: **"black leather jacket"**

### Expected Improvements:

**Before:**

```
✅ Perplexity Sonar: Found 10 real URLs from e-commerce sites
📋 Sample results:
  - Women's Leather Jackets | ZARA: https://www.zara.com/.../woman-outerwear-leather-l1193.html ❌
  - Calvin Klein Leather Jackets: https://www.walmart.com/c/kp/calvin-klein-leather-jackets ❌

🚫 Filtered out category/listing page (9 out of 10 URLs)
   → Found 1 URLs: 0 luxury, 1 mid-range, 0 budget
```

**After (Expected):**

```
✅ Perplexity Sonar: Found 10 real URLs from e-commerce sites
📋 Sample results:
  - Gucci GG Embossed Leather Jacket: https://www.gucci.com/.../jacket-p-807468XNA4F1000 ✅
  - Zara Leather Biker Jacket: https://www.zara.com/.../leather-jacket-p05479247.html ✅
  - Walmart Leather Jacket: https://www.walmart.com/ip/Leather-Jacket-Black/257742010 ✅

✅ Approved shopping site with product ID (7-8 out of 10 URLs)
   → Found 24 URLs: 7 luxury, 9 mid-range, 8 budget
```

---

## 🎯 Why This Should Work

1. **"Show me 10 individual product pages"** - Makes it clear we want **specific products**, not collections
2. **"with its own product ID in the URL"** - Tells Sonar to look for URLs with IDs
3. **Gives URL examples** - `/pr/women/item-p-123456` teaches Sonar what format to look for
4. **Explicitly excludes** - "NOT category pages (/cat/, /l1234.html)" tells Sonar what to avoid
5. **"that I can buy right now"** - Emphasizes purchasable items, not browse pages

---

## 📊 Success Metrics

| Metric           | Before | After (Expected) |
| ---------------- | ------ | ---------------- |
| Product Pages    | 5-10%  | 70-80%           |
| Category Pages   | 90-95% | 20-30%           |
| Valid URLs       | 1/20   | 15-20/30         |
| Scraping Success | 5%     | 60-70%           |

---

## 🔑 Key Changes

1. ✅ **Ultra-specific queries** with explicit instructions
2. ✅ **URL pattern examples** in the query itself
3. ✅ **Explicit exclusions** of what NOT to return
4. ✅ **Enhanced filtering** for Walmart `/ip/` URLs
5. ✅ **More category patterns** to catch `/c/kp/`, `/browse/`, `/sale/`
6. ✅ **Reduced timeout** to 20 seconds (luxury was timing out)

---

## 🎉 Summary

**The Problem:** Sonar returned category pages because queries were too vague

**The Solution:** Extremely specific queries that:

- Explicitly ask for "individual product pages with product IDs"
- Give examples of valid URL formats
- Explicitly exclude category page patterns
- Describe exactly what we want

**Test it now and you should see mostly product pages! 🚀**
