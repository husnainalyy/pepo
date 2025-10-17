# Pepo - AI Product Search Platform

A 3D interactive product search platform powered by AI that provides real-time product discovery with an immersive 3D visualization experience. 

## Table of Contents

1. [API Documentation](#api-documentation)
2. [Data Models](#data-models)
3. [Product Search Flow](#product-search-flow)
4. [Frontend Architecture](#frontend-architecture)

---

## API Documentation

### Authentication APIs

#### `POST /api/auth/signup`

Register a new user account.

```json
// Request
{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "John Doe",
  "gender": "male"
}

// Response
{
  "success": true,
  "user": {
    "userId": "user_id",
    "email": "user@example.com",
    "fullName": "John Doe",
    "gender": "male"
  }
}
```

#### `POST /api/auth/login`

Authenticate user and get access token.

```json
// Request
{
  "email": "user@example.com",
  "password": "password123"
}

// Response
{
  "success": true,
  "user": { /* user object */ },
  "token": "jwt_token_here"
}
```

#### `GET /api/auth/me`

Get current user information.

```json
// Response
{
  "success": true,
  "user": {
    "userId": "user_id",
    "email": "user@example.com",
    "fullName": "John Doe",
    "gender": "male"
  }
}
```

#### `POST /api/auth/logout`

Logout current user.

```json
// Response
{
  "success": true
}
```

#### `PUT /api/auth/update-profile`

Update user profile information.

```json
// Request
{
  "fullName": "John Smith",
  "gender": "male",
  "preferences": {}
}

// Response
{
  "success": true,
  "user": { /* updated user object */ }
}
```

### Product Search APIs

#### `POST /api/products/search-stream`

Main product search with real-time streaming results.

```json
// Request
{
  "query": "blue sweaters",
  "limit": 75,
  "category": "fashion",
  "minPrice": 10,
  "maxPrice": 200,
  "sortBy": "relevance",
  "chatId": "chat_id_optional",
  "createNewChat": false,
  "deepSearch": true
}

// Response (Server-Sent Events)
data: {"type": "chat_created", "chatId": "chat_123"}
data: {"type": "api_progress", "message": "Searching products...", "source": "realtime-search"}
data: {"type": "products", "source": "realtime-search", "products": [...], "count": 25}
data: {"type": "search_complete", "chatId": "chat_123", "searchId": "search_456", "productCount": 75}
```

#### `POST /api/products/related-terms`

Generate AI-powered related search terms.

```json
// Request
{
  "query": "winter jackets"
}

// Response
{
  "success": true,
  "terms": [
    "winter coats",
    "puffer jackets",
    "down jackets",
    "best winter jackets",
    "cheap winter jackets"
  ]
}
```

### Chat Management APIs

#### `GET /api/chats`

Get user's chat history and search sessions.

```json
// Response
{
  "success": true,
  "chats": [
    {
      "_id": "chat_123",
      "title": "Blue sweaters",
      "totalProducts": 45,
      "searches": [...],
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:35:00Z"
    }
  ],
  "totalChats": 5,
  "totalSearches": 12,
  "totalProducts": 450
}
```

#### `GET /api/chats/[chatId]`

Get specific chat with all products.

```json
// Response
{
  "success": true,
  "chat": {
    "_id": "chat_123",
    "title": "Blue sweaters",
    "totalProducts": 45,
    "searches": [...]
  },
  "products": [
    {
      "name": "Blue Cotton Sweater",
      "price": 29.99,
      "image": "https://example.com/image.jpg",
      "link": "https://store.com/product",
      "rating": 4.5,
      "reviewCount": 120,
      "source": "realtime-search"
    }
  ]
}
```

#### `GET /api/chats/[chatId]/searches/[searchId]`

Get products from a specific search within a chat.

```json
// Response
{
  "success": true,
  "search": {
    "_id": "search_456",
    "query": "blue sweaters",
    "productCount": 25,
    "searchTime": 1500,
    "products": ["product_id_1", "product_id_2"],
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "products": [
    /* product objects */
  ]
}
```

### Utility APIs

#### `GET /api/db-health`

Check database connection status.

```json
// Response
{
  "connected": true,
  "error": null
}
```

#### `GET /api/image-proxy?url=<encoded_url>`

Proxy images to avoid CORS issues.

- **Purpose**: Serve product images without CORS restrictions
- **Usage**: `GET /api/image-proxy?url=https%3A//example.com/image.jpg`

---

## Data Models

### User

```typescript
interface User {
  userId: string;
  email: string;
  fullName: string;
  gender: 'male' | 'female' | 'other';
  preferences: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}
```

### Product

```typescript
interface Product {
  _id?: string;
  name: string;
  price: number;
  image: string;
  link: string;
  rating?: number;
  reviewCount?: number;
  discount?: number;
  source: string;
  websiteIconUrl?: string;
  productUrl: string;
  createdAt: string;
  updatedAt: string;
}
```

### Chat

```typescript
interface Chat {
  _id: string;
  userId: string;
  title: string;
  totalProducts: number;
  searches: Search[];
  createdAt: string;
  updatedAt: string;
}
```

### Search

```typescript
interface Search {
  _id: string;
  query: string;
  productCount: number;
  searchTime: number;
  products: string[]; // Array of product IDs
  createdAt: string;
}
```

### SearchParams

```typescript
interface SearchParams {
  query: string;
  limit: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy: 'relevance' | 'price_low' | 'price_high' | 'rating';
}
```

---

## Product Search Flow

### 1. Search Initiation

```
User types query → Frontend validates input → POST /api/products/search-stream
```

### 2. Authentication & Chat Management

```
Verify JWT token → Create/retrieve chat → Generate search session ID
```

### 3. Real-time Search Process

#### Phase 1: Primary Search (RealtimeSearch)

- **API**: RapidAPI Real-time Product Search
- **Products**: 60 products immediately
- **Priority**: Highest (instant results)
- **Features**: Real-time data from multiple retailers

#### Phase 2: Deep Search (Optional)

- **Trigger**: `deepSearch: true` parameter
- **Process**:
  1. **AI Query Optimization**: OpenAI GPT-4 enhances search query
  2. **SerpAPI Search**: Google Shopping with optimized query
  3. **Products**: Up to 100 additional products
  4. **Categorization**: AI-powered product classification

### 4. AI Integration

#### Query Optimization

- **Service**: PromptOptimizationService
- **Model**: GPT-4
- **Input**: User's raw search query
- **Output**: Optimized query, keywords, search strategy

#### Search Categorization

- **Service**: SearchCategorizationService
- **Model**: GPT-4
- **Purpose**: Determine best APIs and search strategy
- **Categories**: Fashion, Electronics, Home Goods, Beauty, etc.

### 5. Product Processing

```
Raw API Data → Product Normalization → Deduplication → Quality Filtering → 3D Visualization
```

### 6. Real-time Streaming

- **Format**: Server-Sent Events (SSE)
- **Events**:
  - `chat_created`: New chat session
  - `api_progress`: Search progress updates
  - `products`: Product batches from different sources
  - `search_complete`: Final results with metadata
- **Frontend**: Updates 3D canvas in real-time

### 7. Data Persistence

```
Search Results → MongoDB Storage → Chat History → User Analytics
```

---

## Frontend Architecture

### Core Technologies

- **Framework**: Next.js 14 with App Router
- **3D Engine**: React Three Fiber (Three.js)
- **Styling**: Tailwind CSS
- **State Management**: React Hooks + Context
- **Animation**: Framer Motion

### Component Structure

#### Main Components

```
src/
├── app/
│   ├── product-search/
│   │   ├── page.tsx                    # Main search page
│   │   └── components/
│   │       ├── ProductSearchDashboard.tsx  # Main dashboard
│   │       └── Sidebar.tsx             # Chat history sidebar
│   └── api/                            # API routes
├── components/
│   ├── ProductCanvas.tsx               # 3D product visualization
│   ├── ProductSphere.tsx              # 3D product sphere
│   ├── ProductDetailModal.tsx         # Product detail modal
│   ├── Hero.tsx                       # Landing page hero
│   └── HowItWorks.tsx                 # How it works section
├── services/                          # API integration services
└── types/                            # TypeScript type definitions
```

### 3D Visualization System

#### ProductCanvas Component

- **Purpose**: Main 3D rendering container
- **Features**:
  - Interactive 3D product sphere
  - Touch/mouse controls for navigation
  - Real-time product updates
  - Mobile-optimized touch gestures

#### ProductSphere Component

- **Purpose**: 3D product arrangement and interaction
- **Layout**: Circular layers with products positioned in 3D space
- **Interaction**: Click/tap to open product details
- **Animation**: Smooth transitions and hover effects

### State Management

#### Search State

```typescript
const [query, setQuery] = useState('');
const [products, setProducts] = useState<Product[]>([]);
const [loading, setLoading] = useState(false);
const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
```

#### Chat State

```typescript
const [chatId, setChatId] = useState<string | null>(null);
const [currentChatSearches, setCurrentChatSearches] = useState<Search[]>([]);
const [selectedSearchId, setSelectedSearchId] = useState<string | null>(null);
```

#### UI State

```typescript
const [hasSearched, setHasSearched] = useState(false);
const [showFilter, setShowFilter] = useState(false);
const [deepSearchEnabled, setDeepSearchEnabled] = useState(false);
```

### Real-time Updates

#### Server-Sent Events (SSE)

```typescript
const response = await fetch('/api/products/search-stream', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query, deepSearch: deepSearchEnabled }),
});

const reader = response.body?.getReader();
// Process streaming data and update UI in real-time
```

#### Product Updates

- **Immediate**: Show first batch of products instantly
- **Progressive**: Add more products as they arrive
- **Visual**: Update 3D canvas with new products
- **Smooth**: Animated transitions for new products

### Mobile Optimization

#### Touch Controls

- **Single Tap**: Select product (open modal)
- **Drag**: Pan around 3D scene
- **Pinch**: Zoom in/out
- **Two-finger**: Rotate view

#### Responsive Design

- **Breakpoints**: Mobile, tablet, desktop
- **Layout**: Adaptive sidebar and main content
- **Performance**: Optimized rendering for mobile devices

### Performance Optimizations

#### 3D Rendering

- **LOD (Level of Detail)**: Reduce complexity for distant objects
- **Frustum Culling**: Only render visible products
- **Texture Optimization**: Compress and cache product images
- **Animation**: Smooth 60fps animations

#### Data Management

- **Pagination**: Load products in batches
- **Caching**: Cache search results and user data
- **Debouncing**: Prevent excessive API calls
- **Memory Management**: Clean up unused 3D objects

### Error Handling

#### API Errors

- **Graceful Degradation**: Continue with available data
- **Retry Logic**: Automatic retry for failed requests
- **User Feedback**: Clear error messages and loading states

#### 3D Rendering Errors

- **Fallback**: Show product list if 3D fails
- **Error Boundaries**: Catch and handle rendering errors
- **Performance Monitoring**: Track frame rates and memory usage

---

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB
- API Keys (OpenAI, SerpAPI, RapidAPI)

### Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/pepo
JWT_SECRET=your-jwt-secret
OPENAI_API_KEY=your-openai-key
SERPAPI_API_KEY=your-serpapi-key
REAL_SEARCH_RAPID_API=your-rapidapi-key
```

### Installation

```bash
npm install
npm run dev
```

### Features

- 🔍 **AI-Powered Search**: Intelligent query optimization and categorization
- 🎨 **3D Visualization**: Interactive 3D product sphere
- 📱 **Mobile Optimized**: Touch-friendly interface
- ⚡ **Real-time Results**: Streaming product updates
- 💾 **Search History**: Persistent chat and search sessions
- 🎯 **Deep Search**: Advanced search with multiple APIs
