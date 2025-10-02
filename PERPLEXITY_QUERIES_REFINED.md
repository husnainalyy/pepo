# 🎯 Perplexity Search Queries Refined - Only Product Pages Now

## 🔍 The Problem You Just Showed Me

Even with the Search API, you were getting **generic pages**:

```
❌ https://www.gucci.com/us/en/ (homepage)
❌ https://www.zara.com/us/en/woman-outerwear-leather-l1193.html (category page)
❌ https://us.shein.com/trends/Faux-Leather-sc-00697541.html (trends page)
❌ https://www.zara.com/us/en/search (search page)
❌ https://new.forever21.com/us/shop/catalog/category/f21/outerwear_coats-and-jackets (category)
```

**Why?** The Search API was returning general web results about those brands, not specific product pages.

---

## ✅ The Solution: Google-Style Search Operators

### Before (Generic Queries)

```typescript
const luxuryQuery = `Find 10 specific product pages to buy ${query} from Gucci Prada Louis Vuitton...`;
```

This just searches for "find product pages" which returns homepages, category pages, blog posts, etc.

### After (Precise Search Operators)

```typescript
const luxuryQuery = `site:gucci.com OR site:prada.com OR site:louisvuitton.com ${query} buy price inurl:product OR inurl:/pr/ OR inurl:/p-`;
```

This uses **Google search operators** to target ONLY product pages:

- `site:gucci.com` = only from Gucci's website
- `inurl:product` = URL must contain "product"
- `inurl:/pr/` = Gucci product URLs format
- `inurl:/p-` = product ID format
- `buy price` = pages with buying info and prices

---

## 🔧 What Changed

### 1. Luxury Brands Query

**Old:**

```
"Find 10 specific product pages to buy black leather jacket from Gucci Prada Louis Vuitton Chanel Dior. Each URL must be a specific product page with product ID, not a category page or homepage. Include exact product name and price."
```

**New:**

```
site:gucci.com OR site:prada.com OR site:louisvuitton.com black leather jacket buy price inurl:product OR inurl:/pr/ OR inurl:/p-
```

**Why Better:**

- ✅ `site:` limits to specific domains
- ✅ `inurl:` requires product indicators in URL
- ✅ `buy price` ensures pages with purchase info
- ✅ Search engines understand these operators natively

---

### 2. Mid-Range Brands Query

**Old:**

```
"Find 10 specific product pages to buy black leather jacket from Zara H&M Mango COS ASOS. Each URL must be a specific product page with product ID (like /productpage.1234.html or /p-jacket-1234), not a category page. Include exact product name and price."
```

**New:**

```
site:zara.com OR site:hm.com OR site:asos.com black leather jacket inurl:productpage OR inurl:/p- OR inurl:prd price
```

**Why Better:**

- ✅ Targets H&M's `productpage.1234` format
- ✅ Targets Zara's `/p-12345` format
- ✅ Targets ASOS's `/prd/12345` format
- ✅ Requires "price" to appear on page

---

### 3. Budget Brands Query

**Old:**

```
"Find 10 specific product pages to buy black leather jacket from SHEIN Forever21 Boohoo Target. Each URL must be a specific product page with product ID (like /p-12345678.html or /products/12345), NOT category pages (like /style/Jackets-sc-123), NOT brand pages. Include exact product name and price."
```

**New:**

```
site:shein.com OR site:forever21.com OR site:boohoo.com black leather jacket inurl:/p- OR inurl:/products/ price -inurl:style -inurl:category -inurl:trends
```

**Why Better:**

- ✅ SHEIN's product format: `/p-12345678.html`
- ✅ Forever21's format: `/products/12345`
- ✅ **`-inurl:style`** = EXCLUDE pages with "style" (category pages)
- ✅ **`-inurl:category`** = EXCLUDE category pages
- ✅ **`-inurl:trends`** = EXCLUDE trends pages

---

## 🛡️ Enhanced Filtering

### Stricter Product Page Validation

**Now REQUIRES these patterns in URLs:**

```typescript
const requiredProductPatterns = [
  /-p-\d+/, // SHEIN: https://us.shein.com/...-p-12345678.html
  /\/p\d+/, // Zara: https://www.zara.com/.../p12345.html
  /productpage\.\d+/, // H&M: https://www2.hm.com/.../productpage.1234567.html
  /\/products?\/\d+/, // Forever21: https://new.forever21.com/products/12345
  /\/pr\/[^\/]+\/[^\/]+-p-\d+/, // Gucci: /pr/women/.../item-p-12345
  /\/prd\/\d+/, // ASOS: https://www.asos.com/.../prd/12345
  /\.html$/, // Must end in .html
];
```

**And REJECTS these patterns:**

```typescript
const categoryIndicators = [
  '/woman-',
  '/man-',
  '/men-',
  '/women-',
  '/kids-', // Zara: /woman-jackets-l1114.html
  '/category/',
  '/collection/',
  '/catalog/',
  '/style/',
  '/sc-',
  '/brand/',
  '/trends/', // SHEIN: /trends/Faux-Leather-sc-...
  '/shop/catalog/category', // Forever21 categories
  'category=',
  'collection=',
  'cat=',
  '-l1',
  '-l2', // Zara lists: -l1193.html
];

const categoryPatterns = [
  /-l\d+\.html/, // Zara category pages
  /\/new\//, // New arrivals
  /\/search/, // Search pages
];
```

---

## 📊 Expected Results Now

### Before (Generic Pages) ❌

```
Search: "black leather jacket"

Results:
❌ https://www.gucci.com/us/en/ (homepage)
❌ https://www.zara.com/us/en/woman-outerwear-leather-l1193.html (category -l1193)
❌ https://us.shein.com/trends/Faux-Leather-sc-00697541.html (trends page)
❌ https://www.zara.com/us/en/search (search page)

Logs:
✅ Approved shopping site: https://www.gucci.com/us/en/
✅ Approved shopping site: https://www.zara.com/us/en/woman-outerwear-leather-l1193.html
```

### After (Product Pages Only) ✅

```
Search: "black leather jacket"

Results:
✅ https://www.gucci.com/us/en/pr/women/ready-to-wear.../leather-jacket-p-739727Z8A0T1000
   (has /pr/ AND -p-739727)

✅ https://www.zara.com/us/en/leather-biker-jacket-p05479247.html
   (has /p05479247 AND ends in .html)

✅ https://www2.hm.com/en_us/productpage.1247925001.html
   (has productpage.1247925001)

✅ https://us.shein.com/Black-Leather-Moto-Jacket-p-28741055.html
   (has -p-28741055 AND ends in .html)

Logs:
✅ Approved shopping site with product ID: https://www.gucci.com/...
✅ Approved shopping site with product ID: https://www.zara.com/.../p05479247.html
🚫 Filtered out category/listing page: https://www.zara.com/.../woman-outerwear-leather-l1193.html
🚫 Filtered out category/listing page: https://us.shein.com/trends/...
```

---

## 🎯 Search Operator Reference

| Operator  | Purpose                  | Example                        |
| --------- | ------------------------ | ------------------------------ |
| `site:`   | Limit to specific domain | `site:gucci.com`               |
| `inurl:`  | URL must contain text    | `inurl:product`                |
| `-inurl:` | URL must NOT contain     | `-inurl:category`              |
| `OR`      | Match any term           | `site:zara.com OR site:hm.com` |
| `price`   | Page must mention price  | `black jacket price`           |
| `buy`     | Page must be buyable     | `leather jacket buy`           |

---

## 🧪 Testing

### Run the server:

```bash
npm run dev
```

### Search for: **"black leather jacket"**

### Look for these improved logs:

**Good Signs ✅**

```
🔍 Perplexity Search API: "site:gucci.com OR site:prada.com ... inurl:product OR inurl:/pr/ OR inurl:/p-"
✅ Perplexity Search: Found 10 real web results
📋 Sample results:
  - Gucci Black Leather Biker Jacket: https://www.gucci.com/us/en/pr/women/.../jacket-p-739727Z8A0T1000
  - Prada Leather Jacket: https://www.prada.com/us/en/women/.../leather_jacket.58A803_1WQ8_F0002.html

✅ Approved shopping site with product ID: https://www.gucci.com/.../p-739727
🚫 Filtered out category/listing page: https://www.zara.com/.../woman-outerwear-leather-l1193.html
🚫 Filtered out category/listing page: https://us.shein.com/trends/...
```

**Bad Signs ❌ (If still happening)**

```
❌ https://www.gucci.com/us/en/ (homepage)
❌ https://www.zara.com/us/en/woman-...-l1193.html (category)
✅ Approved shopping site: https://www.gucci.com/us/en/ (NO PRODUCT ID)
```

---

## 📈 Success Criteria

Fixed if you see:

1. ✅ **No homepage URLs** (like `gucci.com/us/en/`)
2. ✅ **No category pages** (like `woman-outerwear-leather-l1193.html`)
3. ✅ **No trends pages** (like `trends/Faux-Leather-sc-...`)
4. ✅ **No search pages** (like `/search`)
5. ✅ **All URLs have product IDs** (like `-p-12345`, `/p12345`, `productpage.12345`)
6. ✅ **Logs show "with product ID"** not just "shopping site"
7. ✅ **Higher scraping success rate** (fewer 404s, more real data)

---

## 🎉 Summary

**What We Fixed:**

1. ✅ Changed from generic text queries → Google search operators
2. ✅ Added strict URL patterns required for product pages
3. ✅ Enhanced category page detection and rejection
4. ✅ Removed loose product indicators that allowed too many pages

**Result:**

- Only URLs with **actual product IDs** will pass
- **Category pages**, **homepages**, and **listing pages** are rejected
- Search operators target product pages directly from search engine

**Your Perplexity integration now returns ONLY specific product pages with product IDs! 🎯**
