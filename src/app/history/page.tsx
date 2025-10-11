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
  MessageSquare,
  Plus,
  ChevronRight,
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

interface ChatSearch {
  _id: string;
  query: string;
  productCount: number;
  searchTime: number;
  createdAt: string;
}

interface Chat {
  _id: string;
  title: string;
  userId: string;
  searches: ChatSearch[];
  totalProducts: number;
  createdAt: string;
  updatedAt: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [selectedSearch, setSelectedSearch] = useState<ChatSearch | null>(null);
  const [searchProducts, setSearchProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // Load chats when user is authenticated
  useEffect(() => {
    if (user) {
      loadChats();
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

  const loadChats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/chats');
      const data = await response.json();

      if (data.success) {
        setChats(data.chats || []);
      } else {
        setError(data.error || 'Failed to load chats');
      }
    } catch (err) {
      console.error('Failed to load chats:', err);
      setError('Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  const loadSearchProducts = async (chatId: string, searchId: string) => {
    try {
      setLoadingProducts(true);
      setError(null);
      const response = await fetch(`/api/chats/${chatId}/searches/${searchId}`);
      const data = await response.json();

      if (data.success) {
        setSearchProducts(data.products || []);
      } else {
        setError(data.error || 'Failed to load search products');
      }
    } catch (err) {
      console.error('Failed to load search products:', err);
      setError('Failed to load search products');
    } finally {
      setLoadingProducts(false);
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

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Chat Sidebar */}
          <div className="lg:col-span-1">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Chats ({chats.length})
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/home')}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                New Chat
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading chats...</p>
              </div>
            ) : chats.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No chats found</p>
                <p className="text-sm text-gray-500 mt-2">
                  Start searching to create your first chat
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {chats.map((chat) => (
                  <Card
                    key={chat._id}
                    className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                      selectedChat?._id === chat._id
                        ? 'ring-2 ring-green-500 bg-green-50'
                        : 'hover:shadow-sm'
                    }`}
                    onClick={() => {
                      setSelectedChat(chat);
                      setSelectedSearch(null);
                      setSearchProducts([]);
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium text-gray-900 truncate">
                          {chat.title}
                        </h3>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <MessageSquare className="w-4 h-4" />
                          {chat.searches.length} searches
                        </div>
                        <div className="flex items-center gap-1">
                          <Package className="w-4 h-4" />
                          {chat.totalProducts} products
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {formatDate(chat.updatedAt)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Chat Content */}
          <div className="lg:col-span-3">
            {!selectedChat ? (
              <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Select a chat to view searches
                </h3>
                <p className="text-gray-600">
                  Click on any chat from the sidebar to see the search history
                </p>
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {selectedChat.title}
                    </h2>
                    <p className="text-sm text-gray-600">
                      {selectedChat.searches.length} searches •{' '}
                      {selectedChat.totalProducts} products • Last updated{' '}
                      {formatDate(selectedChat.updatedAt)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => router.push('/home')}
                    className="flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    New Search
                  </Button>
                </div>

                {/* Search Badges */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Search History
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {selectedChat.searches.map((search) => (
                      <Button
                        key={search._id}
                        variant={
                          selectedSearch?._id === search._id
                            ? 'default'
                            : 'outline'
                        }
                        onClick={() => {
                          setSelectedSearch(search);
                          loadSearchProducts(selectedChat._id, search._id);
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-200 ${
                          selectedSearch?._id === search._id
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}
                      >
                        <Search className="w-4 h-4" />
                        <span className="truncate max-w-32">
                          {search.query}
                        </span>
                        <span className="text-xs opacity-75">
                          ({search.productCount})
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Products Display */}
                {selectedSearch ? (
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Products for "{selectedSearch.query}"
                        </h3>
                        <p className="text-sm text-gray-600">
                          {selectedSearch.productCount} products • Search time:{' '}
                          {formatSearchTime(selectedSearch.searchTime)} •
                          {formatDate(selectedSearch.createdAt)}
                        </p>
                      </div>
                    </div>

                    {loadingProducts ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
                        <p className="mt-2 text-gray-600">
                          Loading products...
                        </p>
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
                                {product.discount && product.discount > 0 && (
                                  <span className="text-sm text-red-600 font-medium">
                                    -{product.discount}% OFF
                                  </span>
                                )}
                              </div>
                              {product.rating && product.rating > 0 && (
                                <div className="flex items-center gap-1 mb-2">
                                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                  <span className="text-sm text-gray-600">
                                    {product.rating.toFixed(1)} (
                                    {product.reviews || 0} reviews)
                                  </span>
                                </div>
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
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Select a search to view products
                    </h3>
                    <p className="text-gray-600">
                      Click on any search badge above to see the products
                    </p>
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
