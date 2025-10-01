# Environment Variables Guide

This document lists all required environment variables for the Pepo product search application.

## Quick Setup

Create a `.env.local` file in the root directory with the following variables:

```bash
# MongoDB Database
MONGODB_URI=mongodb://localhost:27017/pepo

# JWT Authentication
JWT_SECRET=your-secret-key-here-change-this-in-production

# OpenAI (for search categorization)
OPENAI_API_KEY=sk-your-openai-api-key

# RapidAPI Key (shared across multiple services)
RAPIDAPI_KEY=1c7ceafa4emsh5a360956221a77bp1ab989jsn728310b9563a

# SerpAPI (Google Shopping)
SERPAPI_API_KEY=your-serpapi-key

# Rainforest API (Amazon)
RAINFOREST_API_KEY=your-rainforest-key

# eBay Developer Keys
EBAY_APP_ID=your-ebay-app-id
EBAY_CERT_ID=your-ebay-cert-id

# Perplexity AI (for fashion product discovery)
PERPLEXITY_API_KEY=pplx-your-perplexity-key

# ScrapingBee (for web scraping)
SCRAPINGBEE_API_KEY=your-scrapingbee-key
```

## Variable Details

### Core Services

#### MongoDB

```bash
MONGODB_URI=mongodb://localhost:27017/pepo
```

- **Required:** Yes
- **Purpose:** Database connection for user data and search history
- **Get it:** Install MongoDB locally or use MongoDB Atlas (cloud)
- **URL:** https://www.mongodb.com/

#### JWT Secret

```bash
JWT_SECRET=your-secret-key-here-change-this-in-production
```

- **Required:** Yes
- **Purpose:** Secure user authentication tokens
- **Get it:** Generate a random string (at least 32 characters)
- **Example:** `openssl rand -base64 32` (run in terminal)

#### OpenAI API

```bash
OPENAI_API_KEY=sk-your-openai-api-key
```

- **Required:** Yes
- **Purpose:** Intelligent search categorization (determines which APIs to use)
- **Model:** GPT-4o
- **Get it:** https://platform.openai.com/api-keys
- **Cost:** ~$0.001 per search categorization

---

### Product Search APIs

#### RapidAPI Key (Shared)

```bash
RAPIDAPI_KEY=1c7ceafa4emsh5a360956221a77bp1ab989jsn728310b9563a
```

- **Required:** Yes (for fashion searches)
- **Purpose:** Single key for all RapidAPI services
- **Services using this key:**
  - ✅ Poshmark API (`poshmark-api.p.rapidapi.com`)
  - ✅ Farfetch API (`farfetch-data.p.rapidapi.com`)
  - ✅ Target API (`target-com-shopping-api.p.rapidapi.com`)
  - ✅ Sephora API (`real-time-sephora-api.p.rapidapi.com`)
- **Get it:** https://rapidapi.com/developer/apps
- **Cost:** Varies by API subscription

#### SerpAPI

```bash
SERPAPI_API_KEY=your-serpapi-key
```

- **Required:** Yes
- **Purpose:** Google Shopping search results
- **Get it:** https://serpapi.com/manage-api-key
- **Free tier:** 100 searches/month
- **Cost:** $50/month for 5,000 searches

#### Rainforest API

```bash
RAINFOREST_API_KEY=your-rainforest-key
```

- **Required:** Optional (disabled for fashion)
- **Purpose:** Amazon product search
- **Get it:** https://www.rainforestapi.com/
- **Free tier:** 100 requests/month
- **Cost:** $49/month for 5,000 requests

#### eBay Developer

```bash
EBAY_APP_ID=your-ebay-app-id
EBAY_CERT_ID=your-ebay-cert-id
```

- **Required:** Optional (disabled for fashion)
- **Purpose:** eBay product search
- **Get it:** https://developer.ebay.com/my/keys
- **Free tier:** 5,000 calls/day
- **Cost:** Free for non-commercial use

---

### Fashion-Specific APIs

#### Perplexity AI

```bash
PERPLEXITY_API_KEY=pplx-your-perplexity-key
```

- **Required:** Yes (for fashion searches)
- **Purpose:** Get categorized product URLs (luxury/normal/cheap brands)
- **Model:** `llama-3.1-sonar-large-128k-online`
- **Get it:** https://www.perplexity.ai/settings/api
- **Cost:** ~$0.001 per fashion search

#### ScrapingBee

```bash
SCRAPINGBEE_API_KEY=your-scrapingbee-key
```

- **Required:** Yes (for fashion searches)
- **Purpose:** Scrape product pages from URLs provided by Perplexity
- **Get it:** https://www.scrapingbee.com/account/
- **Free tier:** 1,000 API credits
- **Cost:** ~$0.05 per fashion search (30 URLs × ~1-2 credits each)

---

## API Usage by Category

### Fashion Searches

When a user searches for fashion items (clothing, shoes, accessories):

```
✅ Perplexity AI → Get 30 categorized URLs
✅ ScrapingBee → Scrape those 30 URLs
✅ SerpAPI → Google Shopping results
✅ Poshmark → Fashion marketplace
✅ Farfetch → Luxury fashion
❌ Amazon/Rainforest → DISABLED
❌ eBay → DISABLED
```

**Environment variables needed:**

- `OPENAI_API_KEY`
- `PERPLEXITY_API_KEY`
- `SCRAPINGBEE_API_KEY`
- `SERPAPI_API_KEY`
- `RAPIDAPI_KEY` (for Poshmark, Farfetch)

### Electronics Searches

```
✅ SerpAPI → Google Shopping
✅ Amazon/Rainforest → Amazon products
✅ eBay → Electronics marketplace
✅ Target → Retail electronics
❌ Fashion APIs → DISABLED
```

**Environment variables needed:**

- `OPENAI_API_KEY`
- `SERPAPI_API_KEY`
- `RAINFOREST_API_KEY`
- `EBAY_APP_ID`, `EBAY_CERT_ID`
- `RAPIDAPI_KEY` (for Target)

### Beauty Searches

```
✅ SerpAPI → Google Shopping
✅ Sephora → Beauty specialist
✅ Amazon/Rainforest → Beauty products
✅ Target → Retail beauty
```

**Environment variables needed:**

- `OPENAI_API_KEY`
- `SERPAPI_API_KEY`
- `RAPIDAPI_KEY` (for Sephora, Target)
- `RAINFOREST_API_KEY`

---

## Cost Estimation

### Per Search Costs

**Fashion Search (~90 products):**

- OpenAI categorization: $0.001
- Perplexity URLs: $0.001
- ScrapingBee (30 URLs): $0.05
- SerpAPI: $0.01
- **Total: ~$0.062 per search**

**Electronics Search (~80 products):**

- OpenAI categorization: $0.001
- SerpAPI: $0.01
- RainforestAPI: $0.01
- eBay: Free
- **Total: ~$0.021 per search**

**Beauty Search (~65 products):**

- OpenAI categorization: $0.001
- SerpAPI: $0.01
- Sephora (RapidAPI): Included in subscription
- **Total: ~$0.011 per search**

### Monthly Costs (100 searches each)

| Category                   | Cost            |
| -------------------------- | --------------- |
| Fashion (100 searches)     | $6.20           |
| Electronics (100 searches) | $2.10           |
| Beauty (100 searches)      | $1.10           |
| **Total (300 searches)**   | **$9.40/month** |

---

## Setup Instructions

### 1. Create `.env.local` file

```bash
# In project root
touch .env.local
```

### 2. Add Required Variables

Start with the minimum required variables:

```bash
MONGODB_URI=mongodb://localhost:27017/pepo
JWT_SECRET=$(openssl rand -base64 32)
OPENAI_API_KEY=your-key-here
RAPIDAPI_KEY=your-key-here
SERPAPI_API_KEY=your-key-here
```

### 3. Add Optional APIs

Add these based on which features you want to enable:

```bash
# For fashion searches
PERPLEXITY_API_KEY=your-key-here
SCRAPINGBEE_API_KEY=your-key-here

# For Amazon products
RAINFOREST_API_KEY=your-key-here

# For eBay products
EBAY_APP_ID=your-app-id
EBAY_CERT_ID=your-cert-id
```

### 4. Verify Setup

```bash
npm run dev
# Check console for any missing API key warnings
```

---

## Getting API Keys

### Quick Links

| Service     | Sign Up URL                                    | Dashboard                              |
| ----------- | ---------------------------------------------- | -------------------------------------- |
| OpenAI      | https://platform.openai.com/signup             | https://platform.openai.com/api-keys   |
| RapidAPI    | https://rapidapi.com/auth/sign-up              | https://rapidapi.com/developer/apps    |
| SerpAPI     | https://serpapi.com/users/sign_up              | https://serpapi.com/manage-api-key     |
| Perplexity  | https://www.perplexity.ai/                     | https://www.perplexity.ai/settings/api |
| ScrapingBee | https://www.scrapingbee.com/accounts/register/ | https://www.scrapingbee.com/account/   |
| Rainforest  | https://www.rainforestapi.com/register         | https://app.rainforestapi.com/account  |
| eBay        | https://developer.ebay.com/                    | https://developer.ebay.com/my/keys     |

### RapidAPI Setup (Detailed)

1. **Sign up:** https://rapidapi.com/auth/sign-up
2. **Create an app:** https://rapidapi.com/developer/apps
3. **Subscribe to APIs:**
   - Poshmark API: https://rapidapi.com/marketplace/poshmark-api
   - Farfetch API: https://rapidapi.com/farfetch-data
   - Target API: https://rapidapi.com/target-com-shopping-api
   - Sephora API: https://rapidapi.com/real-time-sephora-api
4. **Copy your RapidAPI key** from the app dashboard
5. **Use the same key** for all RapidAPI services

---

## Security Best Practices

### ⚠️ Never Commit `.env.local`

The `.gitignore` file already excludes `.env*` files. Never commit API keys to git.

### ✅ Use Different Keys for Different Environments

```bash
# Development
.env.local

# Production
.env.production.local
```

### ✅ Rotate Keys Regularly

Change your API keys every 3-6 months or immediately if compromised.

### ✅ Use Environment-Specific Keys

Use different API keys for development, staging, and production.

### ✅ Monitor API Usage

Regularly check your API dashboards for unusual activity.

---

## Troubleshooting

### Missing API Key Errors

```
Error: OPENAI_API_KEY environment variable is required
```

**Solution:** Add the missing key to `.env.local` and restart the server.

### API Key Invalid

```
Error: Authentication failed - Invalid API key
```

**Solution:** Verify the API key is correct and has the necessary permissions.

### Rate Limit Exceeded

```
Error: Rate limit exceeded - Too many requests
```

**Solution:** Upgrade your API plan or reduce request frequency.

### API Subscription Required

```
Error: Access forbidden - API key may not have permission
```

**Solution:** Subscribe to the API on RapidAPI marketplace.

---

## Environment Variables Checklist

### Required (Minimum Setup)

- [ ] `MONGODB_URI`
- [ ] `JWT_SECRET`
- [ ] `OPENAI_API_KEY`
- [ ] `SERPAPI_API_KEY`
- [ ] `RAPIDAPI_KEY`

### Optional (Feature-Specific)

- [ ] `PERPLEXITY_API_KEY` (for fashion searches)
- [ ] `SCRAPINGBEE_API_KEY` (for fashion searches)
- [ ] `RAINFOREST_API_KEY` (for Amazon products)
- [ ] `EBAY_APP_ID` & `EBAY_CERT_ID` (for eBay products)

### Verification

```bash
# Check which variables are set
env | grep -E "(MONGODB_URI|JWT_SECRET|OPENAI|RAPIDAPI|SERPAPI|PERPLEXITY|SCRAPINGBEE|RAINFOREST|EBAY)"
```

---

## Next Steps

1. ✅ Create `.env.local` file
2. ✅ Add required API keys
3. ✅ Test with `npm run dev`
4. ✅ Monitor API usage in dashboards
5. ✅ Set up production environment variables
6. ✅ Configure CI/CD with environment secrets
