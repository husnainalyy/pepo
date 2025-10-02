# 🔧 FIXING 400 BAD REQUEST ERROR

## 🚨 The Error

```
❌ Perplexity error: Request failed with status code 400
```

This means the API request format is invalid.

---

## ✅ What I Fixed

### 1. Changed Model Name

**Before:**

```typescript
model: 'sonar-pro';
```

**After:**

```typescript
model: 'sonar';
```

**Reason:** `sonar-pro` might not be available or might require different parameters. Using base `sonar` model.

### 2. Removed System Message

**Before:**

```typescript
messages: [
  { role: 'system', content: '...' },
  { role: 'user', content: query },
];
```

**After:**

```typescript
messages: [{ role: 'user', content: query }];
```

**Reason:** Sonar models might not support system messages. Keeping only user message.

### 3. Removed `image_format_filter`

**Before:**

```typescript
image_format_filter: ['jpg', 'png', 'webp'];
```

**After:**

```typescript
// Removed
```

**Reason:** This parameter might not be supported by the Sonar API.

### 4. Added Better Error Logging

Now shows:

- Error message
- Full error response data (JSON)
- HTTP status code

---

## 🧪 Test Now

```bash
npm run dev
```

Search for: **"black leather jacket"**

### If Still 400 Error:

Look for the new detailed error logs:

```
❌ Perplexity error: Request failed with status code 400
   Error details: { "error": "...", "message": "..." }
   Status code: 400
```

This will tell us exactly what's wrong with the request.

---

## 🎯 Possible Issues & Solutions

### Issue 1: `search_domain_filter` Not Supported

**Solution:** Remove domain filtering and use generic queries

```typescript
// Remove search_domain_filter parameter
```

### Issue 2: `return_images` Not Supported for Sonar

**Solution:** Remove return_images parameter

```typescript
// Remove return_images parameter
```

### Issue 3: Model Name Wrong

**Solutions to try:**

- `sonar` (current)
- `llama-3.1-sonar-small-128k-online`
- `llama-3.1-sonar-large-128k-online`
- `llama-3.1-sonar-huge-128k-online`

### Issue 4: Authentication Issue

**Check:**

- API key is correct
- API key has proper permissions
- Account has credits/access

---

## 📊 Next Steps

1. **Run the app** and check for detailed error
2. **Copy the full error JSON** from logs
3. **Share it** so I can see exactly what parameter is invalid
4. **We'll adjust** based on the actual error message

---

## 🔑 Valid Sonar API Format

Based on Perplexity docs, minimal valid request:

```typescript
{
  model: 'sonar',
  messages: [
    { role: 'user', content: 'Find black leather jackets' }
  ]
}
```

Optional parameters:

- `return_images: true`
- `search_domain_filter: ['domain.com']`
- `max_tokens: number`
- `temperature: number`

---

**Test it now and share the detailed error output!** 🔍
