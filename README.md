# Pepo Product Research Tool

A comprehensive product research tool that searches across  multiple e-commerce platforms and APIs to find the best products and prices. Built with Next.js, TypeScript, MongoDB, and a service-based architecture.-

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

- **User Authentication**: Secure JWT-based authentication with email and password
- **User Search History**: All searches are automatically saved and linked to users
- **Multi-Platform Search**: Search across Google Shopping, Amazon, eBay, Poshmark, and Farfetch simultaneously
- **Streaming Results**: Real-time product streaming from multiple sources
- **Direct Retailer Links**: All products link directly to retailer websites (no Google redirects)
- **Smart Normalization**: Standardizes product data from different APIs
- **Beautiful UI**: Modern interface with source badges (Google Shopping, Amazon, eBay, Poshmark, Farfetch)
- **Filtering**: Price range, category, rating, and sorting options
- **Real-time Search**: Fast, responsive search with streaming updates
- **Session Management**: Secure HTTP-only cookies with 7-day sessions

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, React 19
- **Backend**: Next.js API Routes, MongoDB with Mongoose
- **Authentication**: JWT with jose, bcryptjs for password hashing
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
   # REQUIRED
   # ========================================

   # MongoDB - For user data and search history
   MONGODB_URI=your_mongodb_connection_string_here

   # JWT Secret - Change this to a random string in production!
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

   # SerpAPI - For Google Shopping product searches
   # Get your free API key at: https://serpapi.com/
   SERPAPI_API_KEY=your_serpapi_key_here

   # ========================================
   # OPTIONAL API KEYS
   # ========================================

   # Rainforest API - For Amazon product searches
   # Get your free API key at: https://www.rainforestapi.com/
   RAINFOREST_API_KEY=your_rainforest_key_here

   # eBay Finding API - For eBay product searches
   # Get your App ID at: https://developer.ebay.com/
   EBAY_APP_ID=your_ebay_app_id_here

   # Poshmark API via RapidAPI - For fashion/apparel searches
   # Get your API key at: https://rapidapi.com/apidojo/api/poshmark
   POSHMARK_RAPIDAPI_KEY=your_poshmark_rapidapi_key_here

   # Farfetch API via RapidAPI - For luxury fashion searches
   # Get your API key at: https://rapidapi.com/datascraper/api/farfetch-data
   FARFETCH_RAPIDAPI_KEY=your_farfetch_rapidapi_key_here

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

### Authentication

- **POST** `/api/auth/signup` - Create new user account
  - Body: `{ name, email, password }`
- **POST** `/api/auth/login` - Login existing user
  - Body: `{ email, password }`
- **POST** `/api/auth/logout` - Logout current user
- **GET** `/api/auth/me` - Get current authenticated user

### Search Products (Protected)

- **POST** `/api/products/search-stream` - Stream product search results
- **Body Parameters:**
  - `query` (required): Search query
  - `limit`: Number of results (default: 50, max: 100)
  - `minPrice`: Minimum price filter
  - `maxPrice`: Maximum price filter
  - `sortBy`: Sort order (relevance, price, rating, newest)

### User Data (Protected)

- **GET** `/api/user/search-history` - Get user's search history
- Returns the last 20 searches with metadata

## 🏛️ Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── signup/route.ts      # User registration
│   │   │   ├── login/route.ts       # User login
│   │   │   ├── logout/route.ts      # User logout
│   │   │   └── me/route.ts          # Get current user
│   │   ├── products/
│   │   │   ├── search-stream/       # Product search endpoint (streaming)
│   │   │   ├── insights/            # AI insights endpoint
│   │   │   └── history/             # Search history endpoint
│   │   └── user/
│   │       └── search-history/      # User's search history
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                     # Main frontend interface
├── components/
│   ├── ui/                          # shadcn/ui components
│   └── AuthForm.tsx                 # Login/Signup component
├── lib/
│   ├── mongodb.ts                   # Database connection
│   ├── auth.ts                      # JWT utilities
│   └── utils.ts
├── models/
│   ├── User.ts                      # User MongoDB schema
│   ├── Product.ts                   # Product MongoDB schema
│   └── SearchHistory.ts             # Search history schema
├── services/
│   ├── integrations/                # External API integrations
│   │   ├── base.ts                  # Base integration class
│   │   ├── openai.ts               # OpenAI integration
│   │   ├── serpapi.ts              # SerpApi integration
│   │   ├── rainforest.ts           # Rainforest (Amazon) integration
│   │   ├── ebay.ts                 # eBay integration
│   │   └── poshmark.ts             # Poshmark integration
│   ├── normalization.ts            # Product data normalization
│   └── productService.ts           # Main product service
└── types/
    └── product.ts                   # TypeScript interfaces
```

## 🔍 How It Works

1. **User Authentication**: User signs up or logs in with email and password
2. **Session Creation**: JWT token is created and stored in HTTP-only cookie
3. **User Input**: Authenticated user enters a product search query
4. **Parallel Search**: All APIs (SerpAPI, Rainforest, eBay, Poshmark, Farfetch) are queried simultaneously
5. **Data Normalization**: Products are standardized to a common format
6. **Streaming Results**: Products appear in real-time as they're found
7. **Database Storage**: Products and search history are saved to MongoDB
8. **User Tracking**: Each search is linked to the authenticated user
9. **Display**: Results are shown in a beautiful grid interface

## 🔐 Authentication System

The application includes a complete authentication system:

### Features

- **User Registration**: Create account with name, email, and password
- **Secure Login**: JWT-based authentication with HTTP-only cookies
- **Session Management**: 7-day sessions with automatic renewal
- **Password Security**: Bcrypt hashing with 10 salt rounds
- **Protected Routes**: All search functionality requires authentication
- **User-Specific Data**: Search history is linked to each user

### Security Measures

- HTTP-only cookies (prevents XSS attacks)
- Secure cookies in production
- Password minimum length (6 characters)
- Email format validation
- JWT token expiration (7 days)

For detailed documentation, see [AUTHENTICATION.md](./AUTHENTICATION.md)

## 🎯 Active APIs

### Currently Implemented

- **SerpAPI (Google Shopping)**: Direct links to retailers like Nike, Dick's Sporting Goods, Lids, official brand stores, etc.
- **Rainforest API (Amazon)**: Real-time Amazon product data with direct Amazon links
- **eBay Finding API**: Real-time eBay listings with direct eBay links (FREE API)
- **Poshmark**: Fashion and apparel listings
- **Farfetch**: Luxury fashion from designers like Gucci, Prada, Balenciaga, etc.

### How It Works

1. **User Authentication**: Users must be logged in to search
2. **Parallel Search**: All APIs are called simultaneously
3. **Stream Results**: Products appear in real-time as they're found
4. **Direct Links**: All products link directly to retailer websites (no redirects)
5. **Source Badges**: UI shows whether products are from Google Shopping (🛒), Amazon (📦), eBay (🏪), Poshmark (👗), or Farfetch (✨)
6. **History Tracking**: Each search is saved to the user's search history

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
