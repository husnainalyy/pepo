export interface Product {
  id?: string;
  name: string;
  price?: number;
  image?: string;
  link: string;
  rating?: number;
  source: string;
  description?: string;
  availability?: string;
  originalPrice?: number;
  discount?: number;
  reviews?: number;
  category?: string;
  brand?: string;
  createdAt?: Date;
  updatedAt?: Date;
  rawData?: {
    [key: string]: any;
    isDirectRetailerLink?: boolean;
    linkSource?: string;
  };
}

export interface SearchHistory {
  id?: string;
  query: string;
  results: Product[];
  totalResults: number;
  searchTime: number;
  createdAt: Date;
  userId?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  source: string;
}

export interface SearchParams {
  query: string;
  limit?: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'price' | 'rating' | 'relevance' | 'newest';
}

// API-specific response interfaces
export interface OpenAISearchResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export interface PerplexitySearchResponse {
  results: Array<{
    title: string;
    url: string;
    snippet: string;
  }>;
}

export interface SerpApiShoppingResponse {
  shopping_results: Array<{
    title: string;
    price: string;
    extracted_price: number;
    thumbnail: string;
    link: string;
    rating: number;
    reviews: number;
    source: string;
  }>;
}

export interface RainforestProductResponse {
  product: {
    title: string;
    price: {
      value: number;
      currency: string;
    };
    main_image: {
      link: string;
    };
    asin: string;
    rating: number;
    reviews_total: number;
    availability: string;
  };
}

export interface EtsyProductResponse {
  results: Array<{
    listing_id: number;
    title: string;
    price: string;
    url: string;
    image_url: string;
    shop_name: string;
    rating: number;
    num_favorers: number;
  }>;
}

export interface EbayProductResponse {
  findItemsAdvancedResponse: {
    searchResult: Array<{
      item: Array<{
        title: string;
        sellingStatus: {
          currentPrice: {
            value: string;
          };
        };
        pictureURLLarge: string;
        viewItemURL: string;
        averageFeedbackRating: number;
        feedbackScore: number;
      }>;
    }>;
  };
}

export interface PoshmarkProductResponse {
  data: Array<{
    title: string;
    price: string;
    image_url: string;
    url: string;
    brand: string;
    condition: string;
  }>;
}
