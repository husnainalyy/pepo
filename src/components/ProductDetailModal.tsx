import { X, Search, Plus, Trash2, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: any | null;
}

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
            className="fixed inset-0 z-40 "
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          >
            <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
              {/* Left: Image */}
              <div className="relative md:w-1/2 w-full bg-gray-100 flex items-center justify-center">
                <img
                  src={product.link}
                  alt={product.name}
                  className="object-cover w-full h-[250px] sm:h-[350px] md:h-[500px]"
                />

                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex gap-2">
                  {[Search, Plus, Trash2].map((Icon, i) => (
                    <button
                      key={i}
                      className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  ))}
                </div>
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
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-normal text-foreground mb-2">
                      {product.name}
                    </h2>
                    <p className="text-2xl sm:text-3xl font-light text-foreground">
                      {product.price}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm sm:text-base text-gray-500">
                      Reviews [{product.reviews}]
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 sm:w-5 sm:h-5 ${
                            i <= product.rating!
                              ? 'fill-black'
                              : 'text-gray-400'
                          }`}
                        />
                      ))}
                      <span className="text-sm sm:text-base ml-1">
                        {product.rating}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 sm:pt-8">
                    <div className="flex items-center gap-3">
                      <div className="text-red-600 font-bold text-lg sm:text-xl">
                        {product.source}
                      </div>
                      <a
                        href={product.websiteIconUrl}
                        target="_blank"
                        className="text-sm sm:text-base text-gray-500 hover:text-black underline"
                      >
                        {product.source.replace(/^https?:\/\//, '')}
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
