'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Loader2,
  ExternalLink,
  Star,
  ShoppingCart,
  LogOut,
  User,
  History,
  Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Product } from '@/types/product';

interface UserData {
  id: string;
  email: string;
  fullName?: string;
  phoneNumber?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  createdAt: string;
  updatedAt: string;
}

export default function Home() {
  const [user, setUser] = useState<UserData | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    sortBy: 'relevance',
  });
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isDeepSearch, setIsDeepSearch] = useState(false);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [currentSearchId, setCurrentSearchId] = useState<string | null>(null);

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
    // Clear any stale chat ID on page load
    setCurrentChatId(null);
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (err) {
      console.error('Auth check failed:', err);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setProducts([]);
      setQuery('');
      setCurrentChatId(null);
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setProducts([]); // Clear previous results
    setImageErrors(new Set()); // Reset image errors for new search

    try {
      // Enhance query with user's gender
      let enhancedQuery = query.trim();
      if (user?.gender && ['male', 'female', 'other'].includes(user.gender)) {
        const genderText =
          user.gender === 'male'
            ? 'for men'
            : user.gender === 'female'
              ? 'for women'
              : 'for all genders';
        enhancedQuery = `${query.trim()} ${genderText}`;
        console.log(`🔍 Enhanced query with gender: "${enhancedQuery}"`);
      }

      const searchBody = {
        query: enhancedQuery,
        limit: 75, // Set to 75 products as requested
        ...(filters.minPrice && { minPrice: parseFloat(filters.minPrice) }),
        ...(filters.maxPrice && { maxPrice: parseFloat(filters.maxPrice) }),
        ...(filters.sortBy !== 'relevance' && { sortBy: filters.sortBy }),
        chatId: currentChatId, // Include current chat ID
        createNewChat: !currentChatId, // Create new chat if no current chat
        deepSearch: isDeepSearch, // Include deep search flag
      };

      const response = await fetch('/api/products/search-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(searchBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body reader available');
      }

      let buffer = '';
      const allProducts: Product[] = [];

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === 'chat_created') {
                setCurrentChatId(data.chatId);
                console.log(`📝 New chat created: ${data.chatId}`);
              } else if (data.type === 'products') {
                console.log(
                  `📦 Received ${data.count} products from ${data.source}${isDeepSearch ? ' (Deep Search)' : ''}`
                );

                // Add new products to the list
                const newProducts = data.products || [];
                allProducts.push(...newProducts);

                // Update state with all products so far
                setProducts([...allProducts]);
              } else if (data.type === 'search_complete') {
                console.log(
                  `✅ Search completed and saved to chat: ${data.chatId}`
                );
                console.log(`📊 Total products saved: ${data.productCount}`);

                // Set pagination state
                setHasMoreProducts(data.hasMoreProducts || false);
                setCurrentSearchId(data.searchId || null);

                if (data.backgroundFetching) {
                  console.log('🔄 Background fetch in progress...');
                }
              } else if (data.type === 'error') {
                console.error(`❌ Error from ${data.source}:`, data.error);
                setError(`Error from ${data.source}: ${data.error}`);
              } else if (data.type === 'complete') {
                console.log('✅ Search completed');
              }
            } catch (parseError) {
              console.error('Error parsing SSE data:', parseError);
            }
          }
        }
      }

      if (allProducts.length === 0) {
        setError('No products found from any source');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError(err instanceof Error ? err.message : 'Network error occurred');
      setProducts([]);
    } finally {
      setLoading(false);
      setIsDeepSearch(false); // Reset deep search flag
    }
  };

  const handleLoadMore = async () => {
    if (!currentChatId || !currentSearchId || !query.trim()) {
      console.error('❌ Load More: Missing required data:', {
        currentChatId,
        currentSearchId,
        query: query.trim(),
      });
      return;
    }

    console.log('🔄 Load More: Starting request with:', {
      chatId: currentChatId,
      searchId: currentSearchId,
      query: query.trim(),
    });

    setIsLoadingMore(true);
    setError(null);

    try {
      const response = await fetch('/api/products/load-more', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chatId: currentChatId,
          searchId: currentSearchId,
          query: query.trim(),
        }),
      });

      const data = await response.json();
      console.log('🔄 Load More: API Response:', data);

      if (data.success) {
        // Refresh the products by fetching from the updated search
        const chatResponse = await fetch(
          `/api/chats/${currentChatId}/searches/${currentSearchId}`
        );
        const chatData = await chatResponse.json();

        console.log('🔄 Load More: Chat data response:', chatData);

        if (chatData.success) {
          setProducts(chatData.products);
          setHasMoreProducts(data.hasMore);
          console.log(`✅ Loaded ${data.addedCount} more products`);
        }
      } else {
        console.error('❌ Load More failed:', data.error);
        setError(data.error || 'Failed to load more products');
      }
    } catch (err) {
      console.error('Load more error:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to load more products'
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  const formatPrice = (price?: number) => {
    if (!price) return 'Price not available';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const renderStars = (rating?: number) => {
    if (!rating) return null;

    return (
      <div className="flex items-center gap-1">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`w-4 h-4 ${
              i < Math.floor(rating)
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-sm text-gray-600 ml-1">{rating.toFixed(1)}</span>
      </div>
    );
  };

  // Show loading spinner while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-green-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect unauthenticated users to the login page
  if (!user) {
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                  <Search className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Pepo Product Research
                </h1>
              </div>
              <p className="text-gray-600 text-lg">
                Discover amazing products from multiple sources
              </p>
              {currentChatId && (
                <div className="mt-2 text-sm text-blue-600">
                  📝 Chat ID: {currentChatId}
                </div>
              )}
              {isDeepSearch && (
                <div className="mt-1 text-sm text-blue-600 font-medium">
                  🔍 Deep Search Mode: Includes Google Shopping (SerpAPI)
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg">
                <User className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  {user.email}
                </span>
              </div>
              <Button
                variant="outline"
                onClick={() => (window.location.href = '/history')}
                className="flex items-center gap-2 px-4 py-2 border-2 border-gray-200 hover:border-blue-500 hover:text-blue-600 transition-colors duration-200"
              >
                <History className="w-4 h-4" />
                Search History
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 border-2 border-gray-200 hover:border-green-500 hover:text-green-600 transition-colors duration-200"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 border-2 border-red-200 hover:border-red-500 hover:text-red-600 transition-colors duration-200"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Form */}
        <div className="mb-8">
          <form onSubmit={handleSearch} className="max-w-4xl mx-auto">
            <div className="relative">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search for products (e.g., 'wireless headphones', 'leather jacket')"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="h-14 pl-12 pr-4 text-lg border-2 border-gray-200 focus:border-green-500 focus:ring-green-500 rounded-xl shadow-sm"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="h-14 px-8 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5 mr-2" />
                      Search
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  disabled={loading || !query.trim()}
                  onClick={() => {
                    setIsDeepSearch(true);
                    handleSearch({
                      preventDefault: () => {},
                    } as React.FormEvent);
                  }}
                  className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading && isDeepSearch ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Deep Searching...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5 mr-2" />
                      Deep Search
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>

        {/* Filters */}
        {showFilters && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Search Filters</CardTitle>
              <CardDescription>Refine your search results</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Min Price ($)
                  </label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={filters.minPrice}
                    onChange={(e) =>
                      setFilters({ ...filters, minPrice: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Price ($)
                  </label>
                  <Input
                    type="number"
                    placeholder="1000"
                    value={filters.maxPrice}
                    onChange={(e) =>
                      setFilters({ ...filters, maxPrice: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sort By
                  </label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters({ ...filters, sortBy: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="relevance">Relevance</option>
                    <option value="price">Price (Low to High)</option>
                    <option value="rating">Rating</option>
                    <option value="newest">Newest</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-8">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Results */}
        {products.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">
                Found {products.length} products
              </h2>
              <div className="flex items-center gap-3 flex-wrap">
                {/* Source breakdown */}
                {(() => {
                  const sources = products.reduce((acc: any, p) => {
                    acc[p.source] = (acc[p.source] || 0) + 1;
                    return acc;
                  }, {});

                  const sourceConfig: any = {
                    serpapi: {
                      label: 'Google Shopping',
                      emoji: '🛒',
                      color: 'bg-green-100 text-green-700 border-green-300',
                    },
                    rainforest: {
                      label: 'Amazon',
                      emoji: '📦',
                      color: 'bg-orange-100 text-orange-700 border-orange-300',
                    },
                    ebay: {
                      label: 'eBay',
                      emoji: '🏪',
                      color: 'bg-blue-100 text-blue-700 border-blue-300',
                    },
                    poshmark: {
                      label: 'Poshmark',
                      emoji: '👗',
                      color: 'bg-pink-100 text-pink-700 border-pink-300',
                    },
                    farfetch: {
                      label: 'Farfetch',
                      emoji: '✨',
                      color: 'bg-purple-100 text-purple-700 border-purple-300',
                    },
                    etsy: {
                      label: 'Etsy',
                      emoji: '🎨',
                      color: 'bg-yellow-100 text-yellow-700 border-yellow-300',
                    },
                    target: {
                      label: 'Target',
                      emoji: '🎯',
                      color: 'bg-red-100 text-red-700 border-red-300',
                    },
                    sephora: {
                      label: 'Sephora',
                      emoji: '💄',
                      color: 'bg-gray-900 text-white border-gray-900',
                    },
                    scraped: {
                      label: 'Scraped',
                      emoji: '🔍',
                      color: 'bg-indigo-100 text-indigo-700 border-indigo-300',
                    },
                  };

                  return Object.entries(sources).map(([source, count]) => (
                    <span
                      key={source}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${sourceConfig[source]?.color || 'bg-gray-100 text-gray-700'}`}
                    >
                      <span>{sourceConfig[source]?.emoji}</span>
                      <span>
                        {sourceConfig[source]?.label}: {count}
                      </span>
                    </span>
                  ));
                })()}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <Card
                  key={`${product.id}-${index}`}
                  className="group hover:shadow-lg transition-all duration-300 border-0 shadow-md"
                >
                  <CardHeader className="p-0">
                    <div className="relative aspect-square overflow-hidden rounded-t-lg">
                      {product.image && !imageErrors.has(index) ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={() =>
                            setImageErrors((prev) => new Set(prev).add(index))
                          }
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <span className="text-gray-400 text-sm">
                            No Image
                          </span>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <CardTitle className="font-inter-tight-custom line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors">
                      {product.name}
                    </CardTitle>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-green-600">
                          ${product.price || 0}
                        </span>
                        {product.discount && product.discount > 0 && (
                          <span className="text-sm text-red-600 font-medium">
                            -{product.discount}% OFF
                          </span>
                        )}
                      </div>
                      {product.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs text-gray-600">
                            {product.rating} ({product.reviews || 0} reviews)
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                          {product.websiteIconUrl && (
                            <img
                              src={product.websiteIconUrl}
                              alt="Store icon"
                              className="w-4 h-4 rounded"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                          <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                            {product.source}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                          onClick={() => window.open(product.link, '_blank')}
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Load More Button */}
        {hasMoreProducts && products.length > 0 && (
          <div className="text-center py-8">
            <Button
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Loading More Products...
                </>
              ) : (
                <>
                  <Package className="w-5 h-5 mr-2" />
                  Load More Products
                </>
              )}
            </Button>
            <p className="text-sm text-gray-600 mt-2">
              Load 30 more products from the database
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && products.length === 0 && (
          <div className="text-center py-16">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold text-gray-900 mb-3">
              Searching for products...
            </h3>
            <p className="text-gray-600">
              Please wait, this might take a moment.
            </p>
          </div>
        )}

        {/* No Results State */}
        {!loading && products.length === 0 && query && !error && (
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-8 bg-gray-100 rounded-full flex items-center justify-center">
              <Search className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">
              No products found
            </h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              We couldn&apos;t find any products matching your search. Try
              adjusting your search terms or filters.
            </p>
            <Button
              onClick={() => setQuery('')}
              variant="outline"
              className="px-6"
            >
              Clear Search
            </Button>
          </div>
        )}

        {/* Initial State */}
        {!loading && products.length === 0 && !query && (
          <div className="text-center py-16">
            <div className="max-w-2xl mx-auto">
              <div className="w-24 h-24 mx-auto mb-8 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center">
                <Search className="w-12 h-12 text-green-600" />
              </div>

              <h3 className="text-3xl font-bold text-gray-900 mb-4">
                Discover Amazing Products
              </h3>
              <p className="text-lg text-gray-600 mb-8 max-w-lg mx-auto">
                Intelligent product search with two modes:
                <br />
                <span className="text-green-600 font-medium">
                  • Quick Search:
                </span>{' '}
                Real-time sources only (fast)
                <br />
                <span className="text-blue-600 font-medium">
                  • Deep Search:
                </span>{' '}
                Includes Google Shopping (comprehensive)
              </p>

              <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6 mb-8">
                <h4 className="font-semibold text-gray-900 mb-4">
                  Try searching for:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>&ldquo;wireless headphones&rdquo;</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>&ldquo;vintage leather jacket&rdquo;</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>&ldquo;kitchen gadgets&rdquo;</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>&ldquo;home decor&rdquo;</span>
                  </div>
                </div>
              </div>

              <div className="text-sm text-gray-500">
                Powered by AI-driven search • Parallel API processing •
                Real-time streaming results
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
