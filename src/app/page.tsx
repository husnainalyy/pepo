'use client';

import { useState } from 'react';
import {
  Search,
  Filter,
  Loader2,
  ExternalLink,
  Star,
  ShoppingCart,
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

export default function Home() {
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

              if (data.type === 'products') {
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
                Discover amazing products from Google Shopping & Amazon
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-6 py-3 border-2 border-gray-200 hover:border-green-500 hover:text-green-600 transition-colors duration-200"
            >
              <Filter className="w-4 h-4" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Button>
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
              <div className="text-sm text-gray-500">
                Powered by Google Shopping & Amazon
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product, index) => (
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
                          setImageErrors((prev) => new Set(prev).add(index));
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
                            : 'text-green-600 border-green-200'
                        }`}
                      >
                        {product.source === 'rainforest'
                          ? '📦 Amazon'
                          : '🛒 Google'}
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
                        {product.brand && product.brand !== 'Unknown' && (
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
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="inline-flex items-center gap-3 mb-4">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              <span className="text-lg font-medium text-gray-900">
                Searching Google Shopping & Amazon...
              </span>
            </div>
            <p className="text-gray-600">
              Finding the best products for you from multiple sources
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
                Search through millions of products from Google Shopping and
                Amazon to find exactly what you&apos;re looking for.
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
                Powered by Google Shopping & Amazon • Real-time product data
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
