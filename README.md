# Pepo Product Research Tool

A comprehensive product research tool that searches across multiple e-commerce platforms and APIs to find the best products and prices. Built with Next.js, TypeScript, MongoDB, and a service-based architecture.

## 🏗️ Architecture

```
Frontend (Next.js) ──> Actions (API Routes) ──> Services ──> MongoDB
                                                      │
                                                      └─> External APIs (Amazon, eBay, AliExpress, SerpApi, etc.)
```

- **Actions**: Thin API routes that only forward requests to services
- **Services**: Contain business logic (fetch from multiple APIs, normalize data, store in DB)
- **API Integrations**: Separate service files per external API
- **MongoDB**: Used for persistence & caching
- **Normalization Layer**: Ensures consistent product format across all sources

## 🚀 Features

- **Multi-Platform Search**: Search across Google Shopping and Amazon simultaneously
- **Streaming Results**: Real-time product streaming from multiple sources
- **Direct Retailer Links**: All products link directly to retailer websites (no Google redirects)
- **Smart Normalization**: Standardizes product data from different APIs
- **Beautiful UI**: Modern interface with source badges (Google Shopping vs Amazon)
- **Filtering**: Price range, category, rating, and sorting options
- **Real-time Search**: Fast, responsive search with streaming updates
- **Modern UI**: Beautiful interface built with shadcn/ui and Tailwind CSS

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, React 19
- **Backend**: Next.js API Routes, MongoDB with Mongoose
- **UI**: shadcn/ui, Tailwind CSS, Lucide React icons
- **APIs**: OpenAI, Perplexity, SerpApi, Rainforest, Etsy, eBay, Poshmark
- **Database**: MongoDB Atlas
- **Development**: ESLint, Prettier, Husky

## 📦 Installation

1. **Clone the repository**

   ```bash
   git clone <your-repo-url>
   cd pepo
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:

   ```env
   # ========================================
   # REQUIRED API KEYS
   # ========================================

   # SerpAPI - For Google Shopping product searches
   # Get your free API key at: https://serpapi.com/
   SERPAPI_API_KEY=your_serpapi_key_here

   # Rainforest API - For Amazon product searches
   # Get your free API key at: https://www.rainforestapi.com/
   RAINFOREST_API_KEY=your_rainforest_key_here

   # ========================================
   # OPTIONAL (For future features)
   # ========================================

   # MongoDB - For search history and analytics
   MONGODB_URI=your_mongodb_connection_string_here

   # OpenAI - For AI-powered features
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔧 API Endpoints

### Search Products

- **GET/POST** `/api/products/search`
- **Query Parameters:**
  - `q` (required): Search query
  - `limit`: Number of results (default: 50, max: 100)
  - `minPrice`: Minimum price filter
  - `maxPrice`: Maximum price filter
  - `sortBy`: Sort order (relevance, price, rating, newest)

### Product Insights

- **GET/POST** `/api/products/insights`
- **Query Parameters:**
  - `q` (required): Search query for insights

### Search History

- **GET** `/api/products/history`
- **Query Parameters:**
  - `userId`: Optional user ID
  - `limit`: Number of history items (default: 10)

## 🏛️ Project Structure

```
src/
├── app/
│   ├── api/
│   │   └── products/
│   │       ├── search/route.ts      # Product search endpoint
│   │       ├── insights/route.ts    # AI insights endpoint
│   │       └── history/route.ts     # Search history endpoint
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                     # Main frontend interface
├── components/
│   └── ui/                          # shadcn/ui components
├── lib/
│   ├── mongodb.ts                   # Database connection
│   └── utils.ts
├── models/
│   ├── Product.ts                   # Product MongoDB schema
│   └── SearchHistory.ts             # Search history schema
├── services/
│   ├── integrations/                # External API integrations
│   │   ├── base.ts                  # Base integration class
│   │   ├── openai.ts               # OpenAI integration
│   │   ├── perplexity.ts           # Perplexity integration
│   │   ├── serpapi.ts              # SerpApi integration
│   │   ├── rainforest.ts           # Rainforest (Amazon) integration
│   │   ├── etsy.ts                 # Etsy integration
│   │   ├── ebay.ts                 # eBay integration
│   │   └── poshmark.ts             # Poshmark integration
│   ├── normalization.ts            # Product data normalization
│   └── productService.ts           # Main product service
└── types/
    └── product.ts                   # TypeScript interfaces
```

## 🔍 How It Works

1. **User Input**: User enters a product search query
2. **AI Enhancement**: OpenAI generates additional search terms
3. **Parallel Search**: All APIs are queried simultaneously
4. **Data Normalization**: Products are standardized to a common format
5. **Deduplication**: Similar products are removed
6. **Relevance Scoring**: Products are ranked by relevance
7. **Caching**: Results are saved to MongoDB for future searches
8. **Display**: Results are shown in a beautiful grid interface

## 🎯 Active APIs

### Currently Implemented

- **SerpAPI (Google Shopping)**: Direct links to retailers like Nike, Dick's Sporting Goods, Lids, official brand stores, etc.
- **Rainforest API (Amazon)**: Real-time Amazon product data with direct Amazon links

### How It Works

1. **Parallel Search**: Both APIs are called simultaneously
2. **Stream Results**: Products appear in real-time as they're found
3. **Direct Links**: All products link directly to retailer websites (no redirects)
4. **Source Badges**: UI shows whether products are from Google Shopping (🛒) or Amazon (📦)

## 🚀 Usage Examples

### Basic Search

```bash
curl "http://localhost:3000/api/products/search?q=wireless%20headphones&limit=20"
```

### Search with Filters

```bash
curl "http://localhost:3000/api/products/search?q=leather%20jacket&minPrice=50&maxPrice=200&sortBy=price"
```

### Get Product Insights

```bash
curl "http://localhost:3000/api/products/insights?q=smartphone%20trends"
```

## 🛡️ Error Handling

The application includes comprehensive error handling:

- API rate limiting and timeout handling
- Graceful degradation when APIs are unavailable
- Input validation and sanitization
- User-friendly error messages

## 📊 Performance Features

- **Parallel API Calls**: All searches run simultaneously
- **MongoDB Caching**: 24-hour cache for repeated searches
- **Smart Deduplication**: Removes duplicate products
- **Relevance Scoring**: Ranks results by relevance to query
- **Pagination**: Efficient handling of large result sets

## 🔧 Development

### Available Scripts

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run start`: Start production server
- `npm run lint`: Run ESLint
- `npm run lint:fix`: Fix ESLint errors
- `npm run format`: Format code with Prettier

### Code Quality

- ESLint for code linting
- Prettier for code formatting
- Husky for git hooks
- TypeScript for type safety

## 🚀 Deployment

1. **Build the application**

   ```bash
   npm run build
   ```

2. **Deploy to Vercel, Netlify, or your preferred platform**

3. **Set environment variables** in your deployment platform

4. **Ensure MongoDB connection** is properly configured

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support or questions, please open an issue in the repository.
