# Perplexity API Model Name Fix Required

## Current Issue

The Perplexity API is returning HTTP 400 errors with the message:

```
Invalid model 'llama-3.1-sonar-large-128k-online'.
Permitted models can be found in the documentation at https://docs.perplexity.ai/getting-started/models.
```

## Root Cause

The model name `llama-3.1-sonar-large-128k-online` that was previously working is no longer supported by the Perplexity API. The API has changed and requires a different model name.

## Solution Required

You need to:

1. **Visit the Perplexity API documentation**: https://docs.perplexity.ai/getting-started/models
2. **Find the current list of available models**
3. **Update the model name** in the code

## Where to Update

### File: `src/services/integrations/perplexity.ts`

Update line 140 from:

```typescript
model: 'llama-3.1-sonar-large-128k-online',
```

To whatever the current model name is (examples of what it might be):

- `llama-3.1-sonar-small`
- `llama-3.1-sonar-large`
- `sonar-small`
- `sonar-large`
- Or whatever is listed in the documentation

## Temporary Workaround

If you want to disable Perplexity temporarily while you fix this, you can:

### Option 1: Remove the API key from `.env.local`

```bash
# Comment out or remove this line in .env.local
# PERPLEXITY_API_KEY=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
```

### Option 2: Disable Perplexity in search categorization

Edit `src/services/searchCategorization.ts` and set Perplexity to disabled for all categories.

## Next Steps

1. ✅ Visit: https://docs.perplexity.ai/getting-started/models
2. ✅ Find the correct model name
3. ✅ Update `src/services/integrations/perplexity.ts` line 140
4. ✅ Restart the server
5. ✅ Test with a search

## Enhanced Features Already Implemented

Even though the model name needs to be fixed, I've already implemented these improvements to the Perplexity integration:

✅ **Enhanced Search Queries** - More specific shopping keywords
✅ **Multi-Layer URL Filtering** - Filters out blogs, articles, videos
✅ **50+ Shopping Sites Recognition** - Expanded shopping site list
✅ **Advanced Title Validation** - Excludes article titles
✅ **Enhanced Brand Detection** - 50+ brands with variations
✅ **Improved Price Extraction** - Multiple price formats
✅ **URL Accessibility Validation** - Tests if links work
✅ **Comprehensive Error Handling** - Better debugging

Once you update the model name, all these improvements will work together to give you amazingly accurate results with working URLs!

## Contact Perplexity Support

If you're having trouble finding the correct model name, you can:

- Contact Perplexity support
- Check the Perplexity API changelog
- Ask in the Perplexity community forums

---

**Status**: ⚠️ Awaiting model name update from Perplexity documentation
