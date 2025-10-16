import { X, Search, Plus, Trash2, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: any | null;
}

// Function to get favicon URL from any website URL
const getFaviconUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    // Use DuckDuckGo service for better reliability
    return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
  } catch {
    return null;
  }
};

export default function ProductDetailModal({
  isOpen,
  onClose,
  product,
}: ProductDetailModalProps) {
  if (!product) return null;
  return (
    <AnimatePresence>
      {isOpen && product && (
        <>

          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[9999] "
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6"
          >
            <div className="relative rounded-2xl w-full max-w-5xl bg-white shadow-2xl  flex flex-col md:flex-row">
              {/* Left: Image */}
              <div className="relative rounded-2xl md:w-1/2 w-full bg-gray-100 flex items-center justify-center">
                <img
                  src={product.image || product.link}
                  alt={product.name}
                  className="object-contain w-full rounded-2xl h-[250px] sm:h-[350px] md:h-[500px]"
                  onError={(e) => {
                    // Fallback to link if image fails to load
                    if (e.currentTarget.src !== product.link) {
                      e.currentTarget.src = product.link;
                    }
                  }}
                />
              </div>

              {/* Action buttons - positioned over the card in center */}
              <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 flex gap-2">
                {[Search, Plus, Trash2].map((Icon, i) => (
                  <button
                    key={i}
                    className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                ))}
              </div>

              {/* Right: Details */}
              <div className="md:w-1/2 w-full p-5 sm:p-6 md:p-8 relative overflow-y-auto max-h-[80vh]">
                <button
                  onClick={onClose}
                  className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div className="space-y-6 mt-8 sm:mt-10 md:mt-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-inte text-foreground mb-2">
                      {product.name}
                    </h2>
                    <p className="text-2xl sm:text-3xl font-semibold text-foreground">
                      ${product.price || '0.00'}
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <span className="text-xl  font-inter text-foreground ">
                      Reviews [{product.reviews || 0}]
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 sm:w-5 sm:h-5 ${
                            i <= (product.rating || 0)
                              ? 'fill-black'
                              : 'text-gray-400'
                          }`}
                        />
                      ))}
                      <span className="text-sm sm:text-base ml-1">
                        {product.rating || 0}
                      </span>
                    </div>
                  </div>

                  <div>
                    {/* Favicon and URL at bottom of modal */}
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-start gap-3 bg-white/90 backdrop-blur-sm rounded-lg p-3">
                      {(() => {
                        const faviconUrl =
                          product.websiteIconUrl || getFaviconUrl(product.link);
                        return faviconUrl ? (
                          <img
                            src={faviconUrl}
                            alt="Website"
                            className="w-10 h-10"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <span className="text-sm font-medium text-gray-600">
                            {(() => {
                              try {
                                const url = new URL(product.link);
                                return url.hostname
                                  .replace(/^www\./, '')
                                  .split('.')[0];
                              } catch {
                                return (
                                  product.source
                                    ?.replace(/^https?:\/\//, '')
                                    .split('.')[0] || 'Website'
                                );
                              }
                            })()}
                          </span>
                        );
                      })()}
                      <a
                        href={product.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-2xl font-inter text-black underline"
                      >
                        {(() => {
                          try {
                            const url = new URL(product.link);
                            return url.hostname.replace(/^www\./, '');
                          } catch {
                            return (
                              product.source?.replace(/^https?:\/\//, '') ||
                              'Visit Store'
                            );
                          }
                        })()}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
