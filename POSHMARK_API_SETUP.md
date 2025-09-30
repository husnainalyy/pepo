# Poshmark API Setup Guide

## Current Issue

You're getting this error:

```
Access forbidden - API key may not have permission for this endpoint
```

This means your RapidAPI key doesn't have an active subscription to the Poshmark API endpoint.

## ✅ Solution - Option 1: Subscribe to Poshmark API on RapidAPI

### Step 1: Visit the Poshmark API on RapidAPI

Go to: https://rapidapi.com/apidojo/api/poshmark

### Step 2: Subscribe to the API

1. Click "Subscribe to Test" or "Pricing" button
2. Choose a plan (they usually have a free tier)
3. Complete the subscription process

### Step 3: Verify Your Subscription

1. Go to your RapidAPI Dashboard: https://rapidapi.com/developer/dashboard
2. Look under "My Subscriptions"
3. Make sure "Poshmark" is listed there

### Step 4: Get Your API Key

1. On the Poshmark API page, go to the "Code Snippets" section
2. Your API key should be shown in the headers as `x-rapidapi-key`
3. Copy this key

### Step 5: Update Your Environment Variable

Make sure your `.env.local` has the correct key:

```env
POSHMARK_RAPIDAPI_KEY=your-actual-rapidapi-key-here
```

### Step 6: Restart Your Server

```bash
# Stop the server (Ctrl+C)
npm run dev
```

## ✅ Solution - Option 2: Disable Poshmark API

If you don't want to use Poshmark or can't get a subscription, the app will work fine without it!

### Option A: Remove the API Key

Just remove or comment out the Poshmark key in `.env.local`:

```env
# POSHMARK_RAPIDAPI_KEY=your-key-here
```

### Option B: Keep It As Is

The app is already configured to gracefully skip Poshmark if it's not available. You'll still get results from:

- ✅ Google Shopping (via SerpAPI)
- ✅ Amazon (via Rainforest API - if configured)
- ✅ eBay (via eBay Finding API - if configured)

## 🔍 Checking Your Current Status

### Server Logs

When you search, check your server terminal. You should see:

- ✅ `✅ Streamed X products from Google Shopping` - This should work
- ⚠️ `⚠️ Poshmark API unavailable` - This is normal if not subscribed
- ⚠️ `⚠️ Rainforest API unavailable` - This is normal if not configured
- ⚠️ `⚠️ eBay API unavailable` - This is normal if not configured

As long as you see Google Shopping products, **your app is working correctly!**

## 📊 API Requirements

### Required (Must Have):

- ✅ **SERPAPI_API_KEY** - For Google Shopping (main data source)
- ✅ **MONGODB_URI** - For database and user authentication
- ✅ **JWT_SECRET** - For user sessions

### Optional (Nice to Have):

- ⭕ **RAINFOREST_API_KEY** - For Amazon products
- ⭕ **EBAY_APP_ID** - For eBay products
- ⭕ **POSHMARK_RAPIDAPI_KEY** - For Poshmark fashion items
- ⭕ **OPENAI_API_KEY** - For AI features

## 🎯 Recommended Setup

For the best experience, we recommend:

1. **Essential**: SerpAPI (Google Shopping) - Always works, gives great results
2. **Good to Have**: eBay API - It's FREE and easy to set up
3. **Optional**: Rainforest (Amazon) - Costs money but provides Amazon data
4. **Optional**: Poshmark - Only if you're specifically searching for fashion/secondhand items

## 🚀 Quick Fix

If you just want the app to work NOW without Poshmark:

1. **Your app is already working!** The error you see is just a warning.
2. Poshmark failures won't stop your searches from working.
3. You'll still get products from Google Shopping and any other configured APIs.
4. Just ignore the Poshmark warnings in the console.

## 💡 Pro Tip

If you're mainly searching for:

- **Electronics, general products**: SerpAPI (Google Shopping) is perfect ✅
- **Amazon deals**: Get Rainforest API
- **Secondhand/bargains**: Get eBay API (it's free!)
- **Fashion/clothing**: Get Poshmark API subscription

You don't need all of them - pick what matches your use case!

## ❓ Still Having Issues?

1. Make sure you restart the server after changing `.env.local`
2. Check that your API keys don't have extra spaces
3. Verify you're subscribed to the right plan on RapidAPI
4. Check the RapidAPI documentation for any rate limits

## 📧 RapidAPI Support

If you can't subscribe or have issues with RapidAPI:

- Visit: https://rapidapi.com/support
- Email: support@rapidapi.com
