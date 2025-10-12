'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ImagePlus,
  ToggleRight,
  SlidersHorizontal,
  MapPin,
  X,
} from 'lucide-react';
import ProductCanvas from './ProductCanvas';
import Sidebar from './Sidebar';
import ProductDetailModal from './ProductDetailModal';

const searchHistory = [
  'Blue sweater',
  'Halloween costume',
  'Press-on nails',
  'iPhone 17 Pro',
  'Cargo shorts',
  'Advent calendar',
  'Chunky gold necklace',
];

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

export default function CircleAnimation() {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setLoading(true);
      await new Promise((r) => setTimeout(r, 1200));
      setLoading(false);
      setHasSearched(true);
    }
  };

  const handleCreateNew = () => {
    setHasSearched(false);
    setQuery('');
    setSelectedProduct(null);
  };

  // If the page is loaded with a ?q=... param (e.g. from Hero), run the search
  // immediately and set hasSearched to true with the same query.
  const searchParams = useSearchParams();
  useEffect(() => {
    const q = searchParams?.get('q') || '';
    if (q && !hasSearched) {
      const run = async () => {
        setQuery(q);
        setLoading(true);
        // replicate existing simulated latency
        await new Promise((r) => setTimeout(r, 1200));
        setLoading(false);
        setHasSearched(true);
      };
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <>
      {/* Sidebar */}
      <Sidebar
        searchHistory={searchHistory}
        onCreateNew={handleCreateNew}
        hasSearched={hasSearched}
      />

      <div
        className={`relative w-full h-screen overflow-hidden bg-[image:var(--gradient-bg)] text-foreground transition-all duration-300
        ${!hasSearched ? 'md:pl-84' : 'md:pl-16'}
      `}
      >
        {/* Background Canvas */}
        <ProductCanvas
          loading={loading}
          active={hasSearched}
          onProductClick={setSelectedProduct}
        />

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
                <div className="relative rounded-3xl px-6 py-4 sm:px-8 sm:py-5 bg-[#dfdeda]/90 backdrop-blur-md flex flex-col items-center">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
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

                    <button
                      type="button"
                      className="flex items-center border border-gray-400 gap-2 px-4 sm:px-5 py-2.5 rounded-full text-sm transition-all"
                    >
                      <ToggleRight className="w-4 h-4" />
                      Give deeper
                    </button>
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
              className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[90%] sm:w-[80%] md:w-auto pointer-events-auto z-30"
            >
              <div className="relative rounded-3xl px-6 sm:px-8 py-4 bg-[#dfdeda]/70 backdrop-blur-md border border-white/30">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Blue sweaters"
                  className="w-full bg-transparent outline-none text-gray-800 text-base sm:text-lg text-center mb-6 sm:mb-8"
                />

                <div className="flex justify-center gap-2 sm:gap-3 flex-wrap">
                  <button
                    type="button"
                    className="flex items-center gap-2 px-4 sm:px-5 py-2 border border-black/50 rounded-full text-sm transition"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Add image
                  </button>

                  <button
                    type="button"
                    className="flex items-center gap-2 px-4 sm:px-5 py-2 border border-black/50 rounded-full text-sm transition"
                  >
                    <ToggleRight className="w-4 h-4" />
                    Dive deeper
                  </button>
                </div>
              </div>

              {/* Tag Suggestions */}
              <div className="flex justify-center flex-wrap gap-2 sm:gap-4 mt-3">
                {tagSuggestions.map((tag, i) => (
                  <button
                    key={i}
                    className="px-3 sm:px-4 py-1 sm:py-2 rounded-full bg-[#dfdeda]/60 text-xs sm:text-sm transition"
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
              <button className="px-4 sm:px-6 py-2 sm:py-3 rounded-full bg-[#3ecfff] text-sm text-gray-900 font-medium shadow-md">
                See what’s trending
              </button>

              <div className="flex flex-col items-end gap-2">
                <button className="px-4 sm:px-6 py-2 rounded-full bg-[#f9b54c] text-sm text-gray-900 font-medium">
                  Customise your galaxy
                </button>

                <button className="px-3 sm:px-4 py-1.5 rounded-full border border-black/50 text-gray-700 text-sm">
                  <SlidersHorizontal className="w-4 h-4 inline mr-2" />
                  Filter
                </button>

                <button className="px-3 sm:px-4 py-1.5 rounded-full border border-black/50 text-gray-700 text-sm">
                  <X className="w-4 h-4 inline mr-2" />
                  Show premium brands only
                </button>

                <button className="px-3 sm:px-4 py-1.5 rounded-full bg-white/25 border border-black text-gray-800 text-sm">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Discount map
                </button>
              </div>
            </motion.div>
          </>
        )}

        {/* Product Detail Modal */}
        <ProductDetailModal
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          product={selectedProduct}
        />
      </div>
    </>
  );
}
