# Environment Variables Setup

## Create `.env.local` file in the root directory

Copy this template and save it as `.env.local` in your project root (`f:\pepo\.env.local`):

```bash
# MongoDB
MONGODB_URI=your-mongodb-uri-here

# RapidAPI (unified key for Poshmark, Farfetch, Target, Sephora)
RAPIDAPI_KEY=your-rapidapi-key-here

# SerpAPI
SERPAPI_KEY=your-serpapi-key-here

# Perplexity AI - 3 Dedicated API Keys (One for Each Price Tier)
# 💎 Luxury tier: For Gucci, Prada, Louis Vuitton, Chanel, Dior, Saint Laurent, Balenciaga, Versace, Givenchy, Burberry
PERPLEXITY_LUXURY_API_KEY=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

# 👔 Mid-range tier: For Zara, H&M, ASOS, Mango, Urban Outfitters, COS, Massimo Dutti, AllSaints, & Other Stories, Reiss
PERPLEXITY_MIDRANGE_API_KEY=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

# 💰 Budget tier: For SHEIN, Forever 21, Boohoo, Target, Walmart, Old Navy, Gap, Uniqlo, PrettyLittleThing, Missguided
PERPLEXITY_BUDGET_API_KEY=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

# ScrapingBee (for scraping product details from URLs)
SCRAPINGBEE_API_KEY=your-scrapingbee-key-here

# OpenAI (for search categorization)
OPENAI_API_KEY=your-openai-key-here
```

---

## Important Notes

### ✅ Already Configured (Your 3 Perplexity Keys)

The 3 Perplexity API keys are **already in the template above**:

1. **Luxury Key**: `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`
2. **Mid-range Key**: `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`
3. **Budget Key**: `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`

### 📝 What You Need to Do

**Replace these placeholders** with your actual API keys:
- `your-mongodb-uri-here` → Your MongoDB connection string
- `your-rapidapi-key-here` → Your RapidAPI key
- `your-serpapi-key-here` → Your SerpAPI key
- `your-scrapingbee-key-here` → Your ScrapingBee key
- `your-openai-key-here` → Your OpenAI key

### 🔒 Security

- ✅ `.env.local` is in `.gitignore` (won't be committed to git)
- ✅ Never share your API keys publicly
- ✅ Keep `.env.local` on your local machine only

---

## Quick Setup Steps

### Option 1: Manual Creation

1. Open your project root folder: `f:\pepo`
2. Create a new file named `.env.local`
3. Copy the template above into it
4. Replace the placeholder values with your real API keys
5. Save the file
6. Restart your dev server

### Option 2: PowerShell Command

```powershell
# Navigate to project root
cd f:\pepo

# Create .env.local with the template
@"
MONGODB_URI=your-mongodb-uri-here
RAPIDAPI_KEY=your-rapidapi-key-here
SERPAPI_KEY=your-serpapi-key-here
PERPLEXITY_LUXURY_API_KEY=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
PERPLEXITY_MIDRANGE_API_KEY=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
PERPLEXITY_BUDGET_API_KEY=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
SCRAPINGBEE_API_KEY=your-scrapingbee-key-here
OPENAI_API_KEY=your-openai-key-here
"@ | Out-File -FilePath .env.local -Encoding utf8

# Then edit .env.local to add your other API keys
```

---

## Verification

After creating `.env.local`, restart your Next.js server and you should see:

```
✅ Perplexity API keys configured:
   💎 Luxury: pplx-IpBOX...
   👔 Mid-range: pplx-yh8iw...
   💰 Budget: pplx-Mw9lu...
```

---

## Troubleshooting

### "API key not found"
- Make sure `.env.local` is in the root directory (`f:\pepo\.env.local`)
- Restart your dev server after creating/editing `.env.local`
- Check that there are no extra spaces around the `=` sign

### "Invalid API key"
- Verify the keys are copied correctly (no extra spaces or line breaks)
- Check that the keys haven't expired on the Perplexity dashboard

---

**All 3 Perplexity keys are ready to use!** 🎉

