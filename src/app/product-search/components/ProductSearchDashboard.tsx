'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ImagePlus,
  ToggleRight,
  SlidersHorizontal,
  MapPin,
  X,
} from 'lucide-react';
import { Switch } from '../../../components/ui/switch';
import ProductCanvas from '../../../components/ProductCanvas';
import Sidebar from './Sidebar';
import ProductDetailModal from '../../../components/ProductDetailModal';

// Removed static search history - now fetched from database

const suggestedSearches = [
  'Fall Outfit ideas 2025',
  'Halloween costumes',
  'Holiday gifts',
  'Warm outfits',
  'Winter jackets',
];

const tagSuggestions = [
  'Blue hats',
  'Autumn sweater',
  'Warm clothes',
  "Women's outfit",
  'Sweater',
  'Autumn',
];

export default function ProductSearchDashboard() {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);
  const [relatedTerms, setRelatedTerms] = useState<string[]>([]);
  const [visibleTerms, setVisibleTerms] = useState<string[]>([]);
  const rotatePosRef = useRef(0);
  const nextTermIndexRef = useRef(0);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [searchId, setSearchId] = useState<string | null>(null);
  const [currentChatSearches, setCurrentChatSearches] = useState<any[]>([]);
  const [selectedSearchId, setSelectedSearchId] = useState<string | null>(null);
  const [deepSearchEnabled, setDeepSearchEnabled] = useState(false);
  const [user, setUser] = useState<any>(null);
  const loadingMessages = [
    'Warming up the galaxy engines... ',
    'Optimizing search with AI intelligence... ',
    'Scanning constellations for products... ',
    'Charting the shortest hyperspace route... ',
    'Assembling your universe of results... ',
    'Polishing stardust on the finds... ',
  ];
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  // Fetch user data on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      }
    };
    fetchUser();
  }, []);

  // Cycle loading messages while loading
  useEffect(() => {
    if (!loading) {
      setLoadingMessageIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [loading]);

  // Rotate related terms: show 4; replace ONE badge every ~3.5s
  useEffect(() => {
    if (!hasSearched || relatedTerms.length === 0) return;
    const maxVisible = Math.min(4, relatedTerms.length);
    const interval = setInterval(() => {
      setVisibleTerms((prev) => {
        if (prev.length === 0) return prev;
        const updated = [...prev];
        const replaceIdx = rotatePosRef.current % maxVisible;
        const nextIdx = nextTermIndexRef.current % relatedTerms.length;
        updated[replaceIdx] = relatedTerms[nextIdx];
        rotatePosRef.current = (rotatePosRef.current + 1) % maxVisible;
        nextTermIndexRef.current =
          (nextTermIndexRef.current + 1) % relatedTerms.length;
        return updated;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, [hasSearched, relatedTerms.length]);

  // Filter states
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({
    minPrice: 0,
    maxPrice: 2000,
    showOnlyWithDiscounts: false,
    showOnlyWithoutDiscounts: false,
    showPremiumBrandsOnly: false,
  });
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  // Filter products based on current filters
  const applyFilters = (productsToFilter: any[]) => {
    return productsToFilter.filter((product) => {
      const price = product.price || 0;

      // Price range filter
      if (price < filters.minPrice || price > filters.maxPrice) {
        return false;
      }

      // Discount filters
      if (filters.showOnlyWithDiscounts && !product.discount) {
        return false;
      }
      if (filters.showOnlyWithoutDiscounts && product.discount) {
        return false;
      }

      // Premium brands filter (you can define what constitutes a premium brand)
      if (filters.showPremiumBrandsOnly) {
        const premiumBrands = [
          'Nike',
          'Adidas',
          'Apple',
          'Samsung',
          'Gucci',
          'Prada',
          'Louis Vuitton',
        ];
        const isPremium = premiumBrands.some(
          (brand) =>
            product.name?.toLowerCase().includes(brand.toLowerCase()) ||
            product.source?.toLowerCase().includes(brand.toLowerCase())
        );
        if (!isPremium) return false;
      }

      return true;
    });
  };

  // Update filtered products when products or filters change
  useEffect(() => {
    const filtered = applyFilters(products);
    setFilteredProducts(filtered);
  }, [products, filters]);

  // Debug current chat searches
  useEffect(() => {
    console.log('Current chat searches updated:', currentChatSearches);
  }, [currentChatSearches]);

  // Function to refresh current chat searches
  const refreshCurrentChatSearches = async (chatId: string) => {
    try {
      console.log('Refreshing chat searches for chatId:', chatId);
      const response = await fetch(`/api/chats/${chatId}`);
      const data = await response.json();

      if (data.success && data.chat) {
        console.log('Chat searches refreshed:', data.chat.searches);
        setCurrentChatSearches(data.chat.searches || []);
      } else {
        console.error('Failed to refresh chat searches:', data.error);
      }
    } catch (error) {
      console.error('Error refreshing chat searches:', error);
    }
  };

  // Function to fetch products for a specific search
  const fetchSearchProducts = async (searchId: string) => {
    if (!chatId) return;

    try {
      setLoading(true);
      loadingRef.current = true;
      console.log('Fetching products for searchId:', searchId);

      const response = await fetch(`/api/chats/${chatId}/searches/${searchId}`);
      const data = await response.json();

      if (data.success && data.products) {
        console.log('Search products loaded:', data.products.length);
        setProducts(data.products);
        setSelectedSearchId(searchId);
        setSearchId(searchId);
        setSelectedProduct(null);

        // Update the query to match the selected search
        if (data.search && data.search.query) {
          setQuery(data.search.query);
        }
      } else {
        console.error('Failed to fetch search products:', data.error);
      }
    } catch (error) {
      console.error('Error fetching search products:', error);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      await performSearch(query.trim());
    }
  };

  const performSearch = async (searchQuery: string, deep?: boolean) => {
    // Use the switch state if deep parameter is not explicitly provided
    const useDeepSearch = deep !== undefined ? deep : deepSearchEnabled;
    console.log(
      `🔄 performSearch called with query: "${searchQuery}", deepSearchEnabled: ${deepSearchEnabled}, current loading: ${loading}`
    );
    setLoading(true);
    loadingRef.current = true;
    console.log(
      `🔄 setLoading(true) called, loadingRef.current: ${loadingRef.current}`
    );
    setHasSearched(true);
    setProducts([]);
    setSelectedProduct(null);
    setSearchId(null);
    setSelectedSearchId(null);
    setRelatedTerms([]);
    setVisibleTerms([]);
    rotatePosRef.current = 0;
    nextTermIndexRef.current = 0;

    // Add the search to frontend state immediately
    const newSearch = {
      _id: `temp_${Date.now()}`, // Temporary ID
      query: searchQuery,
      productCount: 0, // Will be updated when products load
      searchTime: 0, // Will be updated when search completes
      createdAt: new Date().toISOString(),
    };

    // If we have an existing chat, add to current searches
    if (chatId) {
      setCurrentChatSearches((prev) => [...prev, newSearch]);
    }

    // Enhance query with user's gender
    let enhancedQuery = searchQuery;
    if (user?.gender && ['male', 'female', 'other'].includes(user.gender)) {
      const genderText =
        user.gender === 'male'
          ? 'for men'
          : user.gender === 'female'
            ? 'for women'
            : 'for all genders';
      enhancedQuery = `${searchQuery} ${genderText}`;
      console.log(`🔍 Enhanced query with gender: "${enhancedQuery}"`);
    }

    // Store the search query for later use in the streaming logic
    const currentSearchQuery = enhancedQuery;
    const searchStartTime = Date.now();

    try {
      // Call the real-time search API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      console.log('Searching with chatId:', chatId, 'createNewChat:', !chatId);

      // Fire-and-forget: fetch related terms from API
      fetch('/api/products/related-terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d?.terms && Array.isArray(d.terms)) {
            const terms: string[] = d.terms;
            setRelatedTerms(terms);
            const initial = terms.slice(0, Math.min(4, terms.length));
            setVisibleTerms(initial);
            rotatePosRef.current = 0;
            nextTermIndexRef.current = initial.length % terms.length;
          }
        })
        .catch(() => {});

      console.log(
        `🚀 Starting search with deepSearchEnabled: ${deepSearchEnabled}`
      );
      console.log(
        `🚀 Before fetch - loadingRef.current: ${loadingRef.current}`
      );
      const response = await fetch('/api/products/search-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: enhancedQuery,
          limit: 75,
          createNewChat: !chatId, // Only create new chat if no existing chatId
          chatId: chatId, // Use existing chatId if available
          deepSearch: deepSearchEnabled,
        }),
        signal: controller.signal,
      });
      console.log(`📡 Response status: ${response.status}`);
      console.log(`📡 After fetch - loadingRef.current: ${loadingRef.current}`);

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error('Search failed');
      }

      // Handle streaming response
      console.log(`📡 Setting up streaming response reader`);
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let currentChatId: string | null = null;
      let currentSearchId: string | null = null;
      let buffer = '';
      console.log(`📡 Starting to read streaming response`);
      console.log(
        `📡 Initial loading state: ${loading}, loadingRef: ${loadingRef.current}`
      );

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          console.log(`📡 Streaming response completed`);
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        console.log(`📡 Received chunk: ${chunk.length} characters`);
        buffer += chunk;

        // Process complete lines
        const lines = buffer.split('\n');
        // Keep the last line in buffer as it might be incomplete
        buffer = lines.pop() || '';

        for (const line of lines) {
          console.log(`📡 Processing line:`, line);
          if (line.startsWith('data: ')) {
            try {
              const jsonStr = line.slice(6).trim();
              console.log(`📡 JSON string:`, jsonStr);
              if (jsonStr) {
                const data = JSON.parse(jsonStr);
                console.log(
                  `📡 Received streaming data:`,
                  data.type,
                  data.source || 'unknown'
                );

                if (data.type === 'products' && data.products) {
                  // Accumulate products from different sources instead of replacing
                  console.log(
                    `📦 Received ${data.products.length} products from ${data.source || 'unknown'}`
                  );
                  console.log(`📦 First product sample:`, data.products[0]);

                  setProducts((prevProducts) => {
                    const newProducts = data.products.filter(
                      (newProduct: any) =>
                        !prevProducts.some(
                          (existingProduct: any) =>
                            existingProduct.link === newProduct.link ||
                            existingProduct.name === newProduct.name
                        )
                    );

                    const allProducts = [...prevProducts, ...newProducts];
                    console.log(
                      `📦 Added ${newProducts.length} new products from ${data.source || 'unknown'}. Total: ${allProducts.length}`
                    );
                    console.log(
                      `📦 Setting products state to:`,
                      allProducts.length,
                      'products'
                    );
                    console.log(
                      `📦 First few products:`,
                      allProducts.slice(0, 3)
                    );
                    return allProducts;
                  });

                  // Stop loading as soon as we get the first batch of products
                  console.log(
                    `🔍 Checking loading state: data.products.length=${data.products.length}, loading=${loading}, loadingRef=${loadingRef.current}`
                  );
                  if (data.products.length > 0 && loadingRef.current) {
                    console.log(`🛑 Stopping loading - products received!`);
                    setLoading(false);
                    loadingRef.current = false;
                    loadingRef.current = false;
                  } else {
                    console.log(
                      `⏸️ Not stopping loading: products=${data.products.length}, loading=${loading}, loadingRef=${loadingRef.current}`
                    );
                  }
                }

                if (data.type === 'chat_created' && data.chatId) {
                  currentChatId = data.chatId;
                  setChatId(data.chatId);
                  console.log('Chat created with ID:', data.chatId);

                  // Add the current search to the new chat
                  const newSearchForChat = {
                    _id: `temp_${Date.now()}`,
                    query: currentSearchQuery,
                    productCount: 0,
                    searchTime: 0,
                    createdAt: new Date().toISOString(),
                  };
                  setCurrentChatSearches([newSearchForChat]);
                }

                if (data.type === 'complete' && data.chatId) {
                  currentChatId = data.chatId;
                  setChatId(data.chatId);

                  // Also refresh searches when search completes
                  if (data.chatId) {
                    setTimeout(() => {
                      refreshCurrentChatSearches(data.chatId);
                    }, 500);
                  }
                }

                if (data.type === 'search_complete' && data.searchId) {
                  currentSearchId = data.searchId;
                  setSearchId(data.searchId);
                  console.log('Search completed with searchId:', data.searchId);

                  // Update the temporary search with real data
                  setCurrentChatSearches((prev) =>
                    prev.map((search) =>
                      search._id.startsWith('temp_') &&
                      search.query === currentSearchQuery
                        ? {
                            ...search,
                            _id: data.searchId,
                            productCount: products.length,
                            searchTime: Date.now() - searchStartTime,
                          }
                        : search
                    )
                  );

                  // Also refresh from database to get the complete data
                  if (currentChatId) {
                    setTimeout(() => {
                      refreshCurrentChatSearches(currentChatId!);
                    }, 1000);
                  }
                }
              }
            } catch (err) {
              console.warn(
                'Skipping malformed JSON line:',
                line.slice(0, 100) + '...'
              );
            }
          }
        }
      }

      // Process any remaining data in buffer
      if (buffer.trim()) {
        const lines = buffer.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const jsonStr = line.slice(6).trim();
              if (jsonStr) {
                const data = JSON.parse(jsonStr);
                console.log(
                  `📡 Received final streaming data:`,
                  data.type,
                  data.source || 'unknown'
                );

                if (data.type === 'products' && data.products) {
                  // Accumulate products from different sources instead of replacing
                  console.log(
                    `📦 Received ${data.products.length} products from ${data.source || 'unknown'}`
                  );
                  console.log(`📦 First product sample:`, data.products[0]);

                  setProducts((prevProducts) => {
                    const newProducts = data.products.filter(
                      (newProduct: any) =>
                        !prevProducts.some(
                          (existingProduct: any) =>
                            existingProduct.link === newProduct.link ||
                            existingProduct.name === newProduct.name
                        )
                    );

                    const allProducts = [...prevProducts, ...newProducts];
                    console.log(
                      `📦 Added ${newProducts.length} new products from ${data.source || 'unknown'}. Total: ${allProducts.length}`
                    );
                    console.log(
                      `📦 Setting products state to:`,
                      allProducts.length,
                      'products'
                    );
                    console.log(
                      `📦 First few products:`,
                      allProducts.slice(0, 3)
                    );
                    return allProducts;
                  });

                  // Stop loading as soon as we get the first batch of products
                  console.log(
                    `🔍 Checking loading state: data.products.length=${data.products.length}, loading=${loading}, loadingRef=${loadingRef.current}`
                  );
                  if (data.products.length > 0 && loadingRef.current) {
                    console.log(`🛑 Stopping loading - products received!`);
                    setLoading(false);
                    loadingRef.current = false;
                    loadingRef.current = false;
                  } else {
                    console.log(
                      `⏸️ Not stopping loading: products=${data.products.length}, loading=${loading}, loadingRef=${loadingRef.current}`
                    );
                  }
                }

                if (data.type === 'chat_created' && data.chatId) {
                  currentChatId = data.chatId;
                  setChatId(data.chatId);
                  console.log('Chat created with ID:', data.chatId);

                  // Add the current search to the new chat
                  const newSearchForChat = {
                    _id: `temp_${Date.now()}`,
                    query: currentSearchQuery,
                    productCount: 0,
                    searchTime: 0,
                    createdAt: new Date().toISOString(),
                  };
                  setCurrentChatSearches([newSearchForChat]);
                }

                if (data.type === 'complete' && data.chatId) {
                  currentChatId = data.chatId;
                  setChatId(data.chatId);

                  // Also refresh searches when search completes
                  if (data.chatId) {
                    setTimeout(() => {
                      refreshCurrentChatSearches(data.chatId);
                    }, 500);
                  }
                }

                if (data.type === 'search_complete' && data.searchId) {
                  currentSearchId = data.searchId;
                  setSearchId(data.searchId);
                  console.log('Search completed with searchId:', data.searchId);

                  // Update the temporary search with real data
                  setCurrentChatSearches((prev) =>
                    prev.map((search) =>
                      search._id.startsWith('temp_') &&
                      search.query === currentSearchQuery
                        ? {
                            ...search,
                            _id: data.searchId,
                            productCount: products.length,
                            searchTime: Date.now() - searchStartTime,
                          }
                        : search
                    )
                  );

                  // Also refresh from database to get the complete data
                  if (currentChatId) {
                    setTimeout(() => {
                      refreshCurrentChatSearches(currentChatId!);
                    }, 1000);
                  }
                }
              }
            } catch (err) {
              console.warn(
                'Skipping malformed final JSON line:',
                line.slice(0, 100) + '...'
              );
            }
          }
        }
      }

      // Note: Background fetching is now handled by the search-stream API
      // No need to start additional intervals here
      console.log(
        'Search completed with chatId:',
        currentChatId,
        'searchId:',
        currentSearchId
      );
    } catch (error) {
      console.error('Search error:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        console.warn('Search timed out after 30 seconds');
      }
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  // Removed automatic interval fetching - now using manual load more only

  // No intervals to cleanup

  // No automatic interval - only manual load more via button

  // Debug: Log products state changes
  useEffect(() => {
    console.log('Products state updated - total products:', products.length);
    if (products.length > 0) {
      console.log('First product sample:', {
        name: products[0].name,
        image: products[0].image,
        imageUrl: (products[0] as any).imageUrl,
        link: products[0].link,
      });
    }
  }, [products]);

  // Debug: Log loading state changes
  useEffect(() => {
    console.log('🔄 Loading state changed to:', loading);
  }, [loading]);

  const handleCreateNew = () => {
    setHasSearched(false);
    setQuery('');
    setSelectedProduct(null);
    setProducts([]);
    setChatId(null);
    setSearchId(null);
    setSelectedSearchId(null);
    setCurrentChatSearches([]);
    setDeepSearchEnabled(false);

    // Focus the input field
    setTimeout(() => {
      const input = document.querySelector(
        'input[type="text"]'
      ) as HTMLInputElement;
      if (input) {
        input.focus();
      }
    }, 100);
  };

  const handleSearchSelect = async (selectedQuery: string) => {
    setQuery(selectedQuery);
    setSelectedProduct(null);
    setProducts([]);
    setChatId(null);
    setSearchId(null);

    // Perform the search
    await performSearch(selectedQuery);
  };

  const handleChatSelect = async (selectedChatId: string) => {
    try {
      // Fetch the chat and its products
      const response = await fetch(`/api/chats/${selectedChatId}`);
      const data = await response.json();

      if (data.success && data.chat && data.products) {
        setChatId(selectedChatId);
        setHasSearched(true);
        setSelectedProduct(null);
        setCurrentChatSearches(data.chat.searches || []);

        // Show only products from the first search
        if (data.chat.searches && data.chat.searches.length > 0) {
          const firstSearch = data.chat.searches[0];
          setQuery(firstSearch.query);
          setSelectedSearchId(firstSearch._id);

          // Filter products to show only those from the first search
          const firstSearchProducts = data.products.filter((product: any) =>
            firstSearch.products.includes(product._id || product.id)
          );

          setProducts(firstSearchProducts);
          console.log(
            `Showing ${firstSearchProducts.length} products from first search: "${firstSearch.query}"`
          );
        } else {
          // Fallback: show all products if no searches found
          setProducts(data.products);
          setSelectedSearchId(null);
        }
      }
    } catch (error) {
      console.error('Error loading chat:', error);
    }
  };

  // If the page is loaded with a ?q=... param (e.g. from Hero), run the search
  // immediately and set hasSearched to true with the same query.
  const searchParams = useSearchParams();
  useEffect(() => {
    const q = searchParams?.get('q') || '';
    if (q && !hasSearched) {
      setQuery(q);
      performSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <>
      {/* Sidebar */}
      <Sidebar
        onCreateNew={handleCreateNew}
        hasSearched={hasSearched}
        onSearchSelect={handleSearchSelect}
        currentChatId={chatId}
        onChatSelect={handleChatSelect}
      />

      <div
        className={`relative w-full h-screen overflow-hidden text-foreground transition-all duration-300
        ${!hasSearched ? 'md:pl-84' : 'md:pl-16'}
      `}
      >
        {/* Background Image Layer */}
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            background: 'url(/bg.png) no-repeat center center',
            backgroundSize: 'cover',
            backgroundColor: '#f0f0f0', // Subtle fallback color
            zIndex: 0, // keep it behind content but within stacking context
            minHeight: '100vh',
            minWidth: '100vw',
            pointerEvents: 'none',
          }}
        />
        {/* Global Loading Overlay - no background, animated messages */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none px-4 overflow-hidden">
            <div className="h-10 sm:h-12 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={loadingMessageIndex}
                  initial={{
                    y: 24,
                    opacity: 0,
                    filter: 'blur(4px)',
                    scale: 0.98,
                  }}
                  animate={{ y: 0, opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{
                    y: -24,
                    opacity: 0,
                    filter: 'blur(4px)',
                    scale: 1.01,
                  }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="text-base sm:text-lg text-gray-800 tracking-tight"
                >
                  {loadingMessages[loadingMessageIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        )}
        {/* Background Canvas */}
        {hasSearched && (
          <>
            <ProductCanvas
              loading={loading}
              active={hasSearched}
              onProductClick={setSelectedProduct}
              products={filteredProducts}
              modalopen={!!selectedProduct}
            />
          </>
        )}
        

        {/* Main Centered Section */}
        {!hasSearched && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-20 px-4 sm:px-6 md:px-8 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              className="space-y-6"
            >
              {/* Heading */}
              <motion.h1 className="text-4xl sm:text-6xl md:text-8xl lg:text-9xl font-light leading-tight tracking-tighter">
                Launch a new galaxy
              </motion.h1>

              {/* Subtitle */}
              <motion.p className="text-gray-600 text-sm sm:text-base md:text-lg max-w-md sm:max-w-2xl mx-auto">
                Search anything. Find everything. Save it in your own universe.
              </motion.p>

              {/* Search Form */}
              <motion.form
                onSubmit={handleSearch}
                className="w-full max-w-lg sm:max-w-2xl mx-auto mt-10 pointer-events-auto"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
              >
                <div className="relative rounded-3xl px-6 py-4 sm:px-8 sm:py-5 bg-[#dfdeda]/40 backdrop-blur-sm flex flex-col items-center">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && query.trim()) {
                        e.preventDefault();
                        performSearch(query.trim());
                      }
                    }}
                    placeholder="Type to see anything"
                    className="w-full bg-transparent outline-none text-gray-700 text-base sm:text-lg text-center mb-8 sm:mb-10"
                    disabled={loading}
                  />

                  <div className="flex flex-wrap justify-center gap-2 sm:gap-3 text-gray-500">
                    <button
                      type="button"
                      className="flex items-center border border-gray-400 gap-2 px-4 sm:px-5 py-2.5 rounded-full text-sm transition-all"
                    >
                      <ImagePlus className="w-4 h-4" />
                      Add image
                    </button>

                    <div className="flex items-center gap-2 px-4 sm:px-5 py-2.5 border border-gray-400 rounded-full text-sm">
                      <ToggleRight className="w-4 h-4" />
                      <span>AI Deep search</span>
                      <Switch
                        checked={deepSearchEnabled}
                        onCheckedChange={setDeepSearchEnabled}
                        className="ml-2"
                      />
                    </div>
                  </div>

                  {/* Loading Spinner */}
                  {/* {loading && (
                    <div className="absolute -bottom-14 flex flex-col items-center gap-2">
                      <div className="w-8 h-8 border-4 border-foreground/20 border-t-foreground rounded-full animate-spin" />
                      <p className="text-xs sm:text-sm text-muted-foreground animate-pulse">
                        Loading images...
                      </p>
                    </div>
                  )} */}
                </div>

                {/* Suggested Searches */}
                <div className="mt-6 bottom-0 pointer-events-auto">
                  {suggestedSearches.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setQuery(s)}
                      className="px-2 sm:px-4 py-1 cursor-pointer sm:py-2 rounded-full text-xs sm:text-sm text-gray-600 hover:text-black transition"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </motion.form>
            </motion.div>
          </div>
        )}

        {/* After Search UI */}
        {hasSearched && (
          <>
            {/* Bottom Search Bar */}
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[90%] sm:w-[80%] md:w-[40%] pointer-events-auto z-30"
            >
              {/* Recommendations row (outside, above the search bar) */}
              {visibleTerms.length > 0 && (
                <div className="flex justify-center gap-2 sm:gap-3 mb-3 flex-nowrap overflow-hidden whitespace-nowrap">
                  {visibleTerms.map((term, i) => {
                    return (
                      <button
                        key={`rec-out-${i}-${term}`}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm bg-blue-200/40 text-blue-900 border border-blue-300/50 hover:bg-blue-200/60 transition font-nyght-serif"
                      >
                        {term}
                      </button>
                    );
                  })}
                </div>
              )}

              <form
                onSubmit={handleSearch}
                className="relative rounded-3xl px-6 sm:px-8 py-4 bg-[#dfdeda]/20 backdrop-blur-sm border border-white/20"
              >
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && query.trim()) {
                      e.preventDefault();
                      performSearch(query.trim());
                    }
                  }}
                  placeholder="Blue sweaters"
                  className="w-full bg-transparent outline-none text-gray-800 text-base sm:text-lg text-center mb-6 sm:mb-10"
                  disabled={loading}
                />

                <div className="flex justify-center gap-2 sm:gap-3 flex-wrap">
                  <button
                    type="button"
                    className="flex items-center gap-2 px-4 sm:px-5 py-2 border border-black/50 rounded-full text-sm transition"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Add image
                  </button>

                  <div className="flex items-center gap-2 px-4 sm:px-5 py-2 border border-black/50 rounded-full text-sm">
                    
                    <span>AI Deep search</span>
                    <Switch
                      checked={deepSearchEnabled}
                      onCheckedChange={setDeepSearchEnabled}
                      className="ml-2"
                    />
                  </div>
                </div>
              </form>

              {/* Recommendations row (moved above the bar) */}

              {/* Search Badges / Tag Suggestions */}
              <div className="flex justify-center flex-wrap gap-2 sm:gap-4 mt-3">
                {currentChatSearches && currentChatSearches.length > 0
                  ? // Show search badges from current chat
                    currentChatSearches.map((search) => (
                      <button
                        key={search._id}
                        onClick={() => fetchSearchProducts(search._id)}
                        className={`px-3 sm:px-4 py-1 sm:py-2 rounded-full text-xs sm:text-sm transition cursor-pointer ${
                          selectedSearchId === search._id
                            ? 'bg-blue-500 text-white'
                            : 'bg-[#dfdeda]/60 hover:bg-[#dfdeda]/80'
                        }`}
                      >
                        {search.query}
                      </button>
                    ))
                  : // Show default tag suggestions when no chat searches
                    tagSuggestions.map((tag, i) => (
                      <button
                        key={i}
                        onClick={() => setQuery(tag)}
                        className="px-3 sm:px-4 py-1 sm:py-2 rounded-full bg-[#dfdeda]/60 text-xs sm:text-sm transition hover:bg-[#dfdeda]/80 cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
              </div>
            </motion.div>

            {/* Top Right Buttons */}
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="absolute right-4 sm:right-8 top-6 flex flex-col items-end pointer-events-auto z-30 space-y-3 sm:space-y-5"
            >
              <button className="px-4 sm:px-6 py-2 sm:py-3 rounded-full bg-[#3ecfff] text-sm text-gray-900 font-medium font-nyght shadow-md">
                See what's trending
              </button>

              <div className="flex flex-col items-end gap-2">
                <button className="px-4 sm:px-6 py-2 rounded-full bg-[#f9b54c] text-sm text-gray-900 font-medium font-nyght">
                  Customise your galaxy
                </button>

                <button
                  onClick={() => setShowFilter(!showFilter)}
                  className="px-3 sm:px-4 py-1.5 rounded-full border border-black/50 text-gray-700 text-sm hover:bg-white/20 transition"
                >
                  <SlidersHorizontal className="w-4 h-4 inline mr-2" />
                  Filter
                </button>

                {/* Animated Filter Panel - Inline */}
                <AnimatePresence>
                  {showFilter && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, scale: 0.95 }}
                      animate={{ opacity: 1, height: '143px', scale: 1 }}
                      exit={{ opacity: 0, height: 0, scale: 0.95 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                    >
                      <div className="w-[332px] h-[153px] rounded-[30px] pt-[15px] pr-[20px] pb-[15px] pl-[20px] bg-[#FFFEF850] border border-[#19191950] backdrop-blur-[1px] flex flex-col gap-[10px] shadow-xl mb-2">
                        {/* Price Range Filter */}
                        <div>
                          <div className="flex items-center gap-4 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-600">
                                From
                              </span>
                              <input
                                type="number"
                                value={filters.minPrice}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    minPrice: Number(e.target.value),
                                  }))
                                }
                                className="w-20 px-2 py-1 border-b border-gray-300 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                              />
                              <span className="text-sm text-gray-600">$</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-600">to</span>
                              <input
                                type="number"
                                value={filters.maxPrice}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    maxPrice: Number(e.target.value),
                                  }))
                                }
                                className="w-20 px-2 py-1 border-b border-gray-300 bg-transparent text-sm focus:outline-none focus:border-blue-500"
                              />
                              <span className="text-sm text-gray-600">$</span>
                            </div>
                          </div>

                          {/* Price Range Slider */}
                          <div className="relative h-2">
                            {/* Background line */}
                            <div className="absolute w-full h-[1px] bg-black top-1/2 transform -translate-y-1/2"></div>

                            {/* Min price slider */}
                            <input
                              type="range"
                              min="0"
                              max="2000"
                              value={filters.minPrice}
                              onChange={(e) => {
                                const newMin = Number(e.target.value);
                                if (newMin < filters.maxPrice) {
                                  setFilters((prev) => ({
                                    ...prev,
                                    minPrice: newMin,
                                  }));
                                }
                              }}
                              className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer slider-thumb"
                              style={{
                                background: 'transparent',
                                outline: 'none',
                                zIndex: 10,
                              }}
                            />

                            {/* Max price slider */}
                            <input
                              type="range"
                              min="0"
                              max="2000"
                              value={filters.maxPrice}
                              onChange={(e) => {
                                const newMax = Number(e.target.value);
                                if (newMax > filters.minPrice) {
                                  setFilters((prev) => ({
                                    ...prev,
                                    maxPrice: newMax,
                                  }));
                                }
                              }}
                              className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer slider-thumb"
                              style={{
                                background: 'transparent',
                                outline: 'none',
                                zIndex: 20,
                              }}
                            />
                          </div>
                        </div>

                        {/* Discount Filters */}
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-2">
                            Discounts
                          </h3>
                          <div className="space-y-2">
                            <label className="flex items-center gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={filters.showOnlyWithDiscounts}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    showOnlyWithDiscounts: e.target.checked,
                                    showOnlyWithoutDiscounts: e.target.checked
                                      ? false
                                      : prev.showOnlyWithoutDiscounts,
                                  }))
                                }
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">
                                Show only with discounts
                              </span>
                            </label>
                            <label className="flex items-center gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={filters.showOnlyWithoutDiscounts}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    showOnlyWithoutDiscounts: e.target.checked,
                                    showOnlyWithDiscounts: e.target.checked
                                      ? false
                                      : prev.showOnlyWithDiscounts,
                                  }))
                                }
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">
                                Show only without discounts
                              </span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div
                  className={`transition-all duration-300 flex flex-col gap-3 ${showFilter ? 'mt-8' : 'mt-2'}`}
                >
                  <button className="px-3 sm:px-4 py-1.5 rounded-full border border-black/50 text-gray-700 text-sm">
                    <X className="w-4 h-4 inline mr-2" />
                    Show premium brands only
                  </button>

                  <button className="px-3 sm:px-4 py-1.5 rounded-full bg-white/25 border border-black text-gray-800 text-sm">
                    <MapPin className="w-4 h-4 inline mr-2" />
                    Discount map
                  </button>
                </div>
              </div>
            </motion.div>
            {/* Product Detail Modal */}
            
          </>
        )}

      </div>
      <ProductDetailModal
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          product={selectedProduct}
        />
    </>
  );
}
