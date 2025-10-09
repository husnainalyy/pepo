'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Clock,
  Package,
  Trash2,
  ExternalLink,
  Star,
  ShoppingCart,
  LogOut,
  User,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  name: string;
  email: string;
}

interface SearchHistoryItem {
  _id: string;
  query: string;
  totalResults: number;
  searchTime: number;
  createdAt: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSearch, setSelectedSearch] =
    useState<SearchHistoryItem | null>(null);
  const [searchProducts, setSearchProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // Load search history when user is authenticated
  useEffect(() => {
    if (user) {
      loadSearchHistory();
    }
  }, [user]);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        router.push('/');
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      router.push('/');
    } finally {
      setAuthLoading(false);
    }
  };

  const loadSearchHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/user/search-history');
      const data = await response.json();

      if (data.success) {
        setHistory(data.history);
      } else {
        setError(data.error || 'Failed to load search history');
      }
    } catch (err) {
      console.error('Failed to load search history:', err);
      setError('Failed to load search history');
    } finally {
      setLoading(false);
    }
  };

  const loadSearchResults = async (searchId: string) => {
    try {
      setLoadingProducts(true);
      setError(null);
      const response = await fetch(`/api/user/search-history/${searchId}`);
      const data = await response.json();

      if (data.success) {
        setSearchProducts(data.products);
      } else {
        setError(data.error || 'Failed to load search results');
      }
    } catch (err) {
      console.error('Failed to load search results:', err);
      setError('Failed to load search results');
    } finally {
      setLoadingProducts(false);
    }
  };

  const deleteSearchHistory = async (searchId: string) => {
    try {
      const response = await fetch(`/api/user/search-history/${searchId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        setHistory(history.filter((item) => item._id !== searchId));
        if (selectedSearch?._id === searchId) {
          setSelectedSearch(null);
          setSearchProducts([]);
        }
      } else {
        setError(data.error || 'Failed to delete search history');
      }
    } catch (err) {
      console.error('Failed to delete search history:', err);
      setError('Failed to delete search history');
    }
  };

  const clearAllHistory = async () => {
    if (!confirm('Are you sure you want to clear all search history?')) {
      return;
    }

    try {
      const response = await fetch('/api/user/search-history/clear', {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        setHistory([]);
        setSelectedSearch(null);
        setSearchProducts([]);
      } else {
        setError(data.error || 'Failed to clear search history');
      }
    } catch (err) {
      console.error('Failed to clear search history:', err);
      setError('Failed to clear search history');
    }
  };

  const handleImageError = (index: number) => {
    setImageErrors((prev) => new Set(prev).add(index));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatSearchTime = (searchTime: number) => {
    return `${(searchTime / 1000).toFixed(1)}s`;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to home page
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                onClick={() => router.push('/')}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Search
              </Button>
              <h1 className="text-2xl font-bold text-gray-900">
                Search History
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg">
                <User className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  {user.name}
                </span>
              </div>
              <Button
                variant="outline"
                onClick={() => router.push('/')}
                className="flex items-center gap-2 px-4 py-2 border-2 border-gray-200 hover:border-green-500 hover:text-green-600 transition-colors duration-200"
              >
                <Search className="w-4 h-4" />
                New Search
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Search History List */}
          <div className="lg:col-span-1">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Recent Searches ({history.length})
              </h2>
              {history.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearAllHistory}
                  className="text-red-600 hover:text-red-700 hover:border-red-300"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              )}
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading history...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No search history found</p>
                <p className="text-sm text-gray-500 mt-2">
                  Start searching to see your history here
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <Card
                    key={item._id}
                    className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                      selectedSearch?._id === item._id
                        ? 'ring-2 ring-green-500 bg-green-50'
                        : 'hover:shadow-sm'
                    }`}
                    onClick={() => {
                      setSelectedSearch(item);
                      loadSearchResults(item._id);
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium text-gray-900 truncate">
                          {item.query}
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSearchHistory(item._id);
                          }}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Package className="w-4 h-4" />
                          {item.totalResults} products
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {formatSearchTime(item.searchTime)}
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {formatDate(item.createdAt)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Search Results */}
          <div className="lg:col-span-2">
            {!selectedSearch ? (
              <div className="text-center py-12">
                <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Select a search to view results
                </h3>
                <p className="text-gray-600">
                  Click on any search from the list to see the saved products
                </p>
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Results for "{selectedSearch.query}"
                    </h2>
                    <p className="text-sm text-gray-600">
                      {selectedSearch.totalResults} products •{' '}
                      {formatDate(selectedSearch.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() =>
                      router.push(
                        `/?q=${encodeURIComponent(selectedSearch.query)}`
                      )
                    }
                    className="flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    Search Again
                  </Button>
                </div>

                {loadingProducts ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading products...</p>
                  </div>
                ) : searchProducts.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">
                      No products found for this search
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {searchProducts.map((product, index) => (
                      <Card
                        key={product.id}
                        className="group hover:shadow-lg transition-shadow duration-200"
                      >
                        <CardHeader className="p-0">
                          <div className="aspect-square relative overflow-hidden rounded-t-lg">
                            {product.image && !imageErrors.has(index) ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                onError={() => handleImageError(index)}
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                <Package className="w-12 h-12 text-gray-400" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-sm">
                              <span className="text-xs font-medium text-gray-600">
                                {product.source}
                              </span>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4">
                          <h3 className="font-medium text-gray-900 line-clamp-2 mb-2">
                            {product.name}
                          </h3>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg font-bold text-green-600">
                              ${product.price || 0}
                            </span>
                            {product.originalPrice &&
                              product.originalPrice > (product.price || 0) && (
                                <span className="text-sm text-gray-500 line-through">
                                  ${product.originalPrice}
                                </span>
                              )}
                          </div>
                          {product.brand && (
                            <p className="text-sm text-gray-600 mb-2">
                              {product.brand}
                            </p>
                          )}
                          <div className="flex items-center justify-between">
                            <Button
                              size="sm"
                              onClick={() =>
                                window.open(product.link, '_blank')
                              }
                              className="flex items-center gap-1"
                            >
                              <ExternalLink className="w-4 h-4" />
                              View
                            </Button>
                            {product.rating && product.rating > 0 && (
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                <span className="text-sm text-gray-600">
                                  {product.rating.toFixed(1)}
                                </span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
