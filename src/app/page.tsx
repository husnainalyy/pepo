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
import AuthForm from '@/components/AuthForm';

interface UserData {
  id: string;
  email: string;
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

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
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
      const searchBody = {
        query: query.trim(),
        limit: 100, // Request maximum to get all available results from both APIs
        ...(filters.minPrice && { minPrice: parseFloat(filters.minPrice) }),
        ...(filters.maxPrice && { maxPrice: parseFloat(filters.maxPrice) }),
        ...(filters.sortBy !== 'relevance' && { sortBy: filters.sortBy }),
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

              if (data.type === 'start') {
                console.log('🚀 Starting intelligent search...');
              } else if (data.type === 'fashion_detection') {
                console.log(`🧠 ${data.message}`);
              } else if (data.type === 'api_progress') {
                console.log(`📡 ${data.message}`);
              } else if (data.type === 'scraping_progress') {
                console.log(`🔄 ${data.message}`);
              } else if (data.type === 'products') {
                console.log(
                  `📦 Received ${data.count} products from ${data.source}`
                );

                // Add new products to the list
                const newProducts = data.products || [];
                allProducts.push(...newProducts);

                // Update state with all products so far
                setProducts([...allProducts]);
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

  // Show auth form if not authenticated
  if (!user) {
    return <AuthForm onSuccess={checkAuth} />;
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

            {/* Group products by source */}
            {(() => {
              const sourceConfig: any = {
                serpapi: {
                  label: 'Google Shopping (SerpAPI)',
                  emoji: '🛒',
                  color: 'text-green-600',
                  borderColor: 'border-green-200',
                  description: 'Products from Google Shopping via SerpAPI',
                },
                rainforest: {
                  label: 'Amazon',
                  emoji: '📦',
                  color: 'text-orange-600',
                  borderColor: 'border-orange-200',
                  description: 'Products from Amazon',
                },
                ebay: {
                  label: 'eBay',
                  emoji: '🏪',
                  color: 'text-blue-600',
                  borderColor: 'border-blue-200',
                  description: 'Products from eBay',
                },
                poshmark: {
                  label: 'Poshmark (Scraped)',
                  emoji: '👗',
                  color: 'text-pink-600',
                  borderColor: 'border-pink-200',
                  description: 'Fashion items scraped from Poshmark',
                },
                farfetch: {
                  label: 'Farfetch (Scraped)',
                  emoji: '✨',
                  color: 'text-purple-600',
                  borderColor: 'border-purple-200',
                  description: 'Luxury fashion items scraped from Farfetch',
                },
                etsy: {
                  label: 'Etsy',
                  emoji: '🎨',
                  color: 'text-yellow-600',
                  borderColor: 'border-yellow-200',
                  description: 'Handmade and unique items from Etsy',
                },
                'realtime-search': {
                  label: 'Real-Time Search',
                  emoji: '⚡',
                  color: 'text-cyan-600',
                  borderColor: 'border-cyan-200',
                  description:
                    'Real-time product search from multiple retailers',
                },
                target: {
                  label: 'Target',
                  emoji: '🎯',
                  color: 'text-red-600',
                  borderColor: 'border-red-200',
                  description: 'Products from Target',
                },
                sephora: {
                  label: 'Sephora',
                  emoji: '💄',
                  color: 'text-black',
                  borderColor: 'border-black',
                  description: 'Beauty products from Sephora',
                },
                scraped: {
                  label: 'Scraped Products',
                  emoji: '🔍',
                  color: 'text-indigo-600',
                  borderColor: 'border-indigo-200',
                  description: 'Products scraped from various sources',
                },
              };

              // Group products by source
              const groupedProducts = products.reduce((acc: any, product) => {
                if (!acc[product.source]) {
                  acc[product.source] = [];
                }
                acc[product.source].push(product);
                return acc;
              }, {});

              return Object.entries(groupedProducts).map(
                ([source, sourceProducts]: [string, any]) => (
                  <div key={source} className="mb-12">
                    {/* Source Header */}
                    <div
                      className={`flex items-center gap-3 mb-6 pb-3 border-b-2 ${sourceConfig[source]?.borderColor || 'border-gray-200'}`}
                    >
                      <span className="text-3xl">
                        {sourceConfig[source]?.emoji}
                      </span>
                      <div className="flex-1">
                        <h3
                          className={`text-2xl font-bold ${sourceConfig[source]?.color || 'text-gray-900'}`}
                        >
                          {sourceConfig[source]?.label || source}
                        </h3>
                        {sourceConfig[source]?.description && (
                          <p className="text-sm text-gray-600 mt-1">
                            {sourceConfig[source].description}
                          </p>
                        )}
                      </div>
                      <span className="text-lg text-gray-500">
                        ({sourceProducts.length}{' '}
                        {sourceProducts.length === 1 ? 'product' : 'products'})
                      </span>
                    </div>

                    {/* Products Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {sourceProducts.map((product: any, index: number) => (
                        <Card
                          key={`${product.name}-${index}`}
                          className="group overflow-hidden hover:shadow-xl transition-all duration-300 border-0 shadow-md bg-white"
                        >
                          {/* Image Container */}
                          <div className="relative aspect-square bg-gray-100 overflow-hidden">
                            {product.image && !imageErrors.has(index) ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                onError={() => {
                                  setImageErrors((prev) =>
                                    new Set(prev).add(index)
                                  );
                                }}
                                onLoad={() => {
                                  setImageErrors((prev) => {
                                    const newSet = new Set(prev);
                                    newSet.delete(index);
                                    return newSet;
                                  });
                                }}
                              />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                                <div className="text-center">
                                  <div className="w-16 h-16 mx-auto mb-3 bg-gray-300 rounded-full flex items-center justify-center">
                                    <ShoppingCart className="w-8 h-8 text-gray-400" />
                                  </div>
                                  <p className="text-sm text-gray-500 font-medium">
                                    No Image Available
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Source Badge */}
                            <div className="absolute top-3 right-3">
                              <span
                                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/90 backdrop-blur-sm border ${
                                  product.source === 'rainforest'
                                    ? 'text-orange-600 border-orange-200'
                                    : product.source === 'ebay'
                                      ? 'text-blue-600 border-blue-200'
                                      : product.source === 'poshmark'
                                        ? 'text-pink-600 border-pink-200'
                                        : product.source === 'farfetch'
                                          ? 'text-purple-600 border-purple-200'
                                          : product.source === 'target'
                                            ? 'text-red-600 border-red-200'
                                            : product.source === 'sephora'
                                              ? 'text-black border-black'
                                              : product.source === 'scraped'
                                                ? 'text-indigo-600 border-indigo-200'
                                                : 'text-green-600 border-green-200'
                                }`}
                              >
                                {product.source === 'rainforest'
                                  ? '📦 Amazon'
                                  : product.source === 'ebay'
                                    ? '🏪 eBay'
                                    : product.source === 'poshmark'
                                      ? '👗 Poshmark (Scraped)'
                                      : product.source === 'farfetch'
                                        ? '✨ Farfetch (Scraped)'
                                        : product.source === 'target'
                                          ? '🎯 Target'
                                          : product.source === 'sephora'
                                            ? '💄 Sephora'
                                            : product.source === 'scraped'
                                              ? '🔍 Scraped'
                                              : '🛒 Google Shopping'}
                              </span>
                            </div>
                          </div>

                          {/* Card Content */}
                          <CardContent className="p-5 flex flex-col h-full">
                            {/* Product Title */}
                            <div className="mb-3">
                              <h3 className="font-semibold text-gray-900 text-base leading-tight line-clamp-2 mb-2">
                                {product.name}
                              </h3>

                              {product.description && (
                                <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                                  {product.description}
                                </p>
                              )}
                            </div>

                            {/* Price and Rating */}
                            <div className="mt-auto space-y-3">
                              {/* Price */}
                              <div className="flex items-center justify-between">
                                <span className="text-xl font-bold text-green-600">
                                  {formatPrice(product.price)}
                                </span>
                                {product.brand &&
                                  product.brand !== 'Unknown' && (
                                    <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                                      {product.brand}
                                    </span>
                                  )}
                              </div>

                              {/* Rating */}
                              {product.rating && product.rating > 0 && (
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1">
                                    {renderStars(product.rating)}
                                    <span className="text-sm text-gray-600 ml-1">
                                      {product.rating.toFixed(1)}
                                    </span>
                                  </div>
                                  {product.reviews && product.reviews > 0 && (
                                    <span className="text-sm text-gray-500">
                                      {product.reviews.toLocaleString()} reviews
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Action Button */}
                              <div>
                                <Button
                                  asChild
                                  className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 transition-colors duration-200"
                                  size="sm"
                                >
                                  <a
                                    href={product.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-2"
                                  >
                                    <ShoppingCart className="w-4 h-4" />
                                    View Product
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )
              );
            })()}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="inline-flex items-center gap-3 mb-4">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              <span className="text-lg font-medium text-gray-900">
                Intelligent search in progress...
              </span>
            </div>
            <p className="text-gray-600">
              Analyzing your query and searching multiple sources in parallel
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && products.length === 0 && query && (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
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
                Intelligent product search that automatically detects fashion
                vs. general queries and searches the most relevant sources in
                parallel for real-time results.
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
