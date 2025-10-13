import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
import { SearchHistoryService } from '@/services/searchHistoryService';
import { getCurrentUser } from '@/lib/auth';
import { SearchParams } from '@/types/product';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, limit, category, minPrice, maxPrice, sortBy } = body;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Query is required and must be a non-empty string',
        },
        { status: 400 }
      );
    }

    const searchParams: SearchParams = {
      query: query.trim(),
      limit: Math.min(limit || 50, 100), // Cap at 100 results
      category,
      minPrice: minPrice ? Math.max(0, minPrice) : undefined,
      maxPrice: maxPrice ? Math.max(0, maxPrice) : undefined,
      sortBy: sortBy || 'relevance',
    };

    const productService = new ProductService();
    const result = await productService.searchProducts(searchParams);

    if (result.success && Array.isArray(result.data)) {
      // Get current user for saving search history
      const user = await getCurrentUser();

      // Save search results to database (async, don't wait)
      if (result.data.length > 0) {
        SearchHistoryService.saveSearchResults(
          searchParams.query,
          result.data,
          user?.userId,
          Date.now() // Simple search time measurement
        ).catch((error) => {
          console.error('Error saving search history:', error);
        });
      }

      return NextResponse.json({
        success: true,
        data: result.data,
        totalResults: result.data.length,
        source: result.source,
      });
    } else {
      console.error('Product search failed:', result.error);
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Unknown error occurred',
          data: [], // Ensure data is always an array
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        data: [], // Ensure data is always an array
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams: urlSearchParams } = new URL(request.url);
    const query = urlSearchParams.get('q');
    const limit = urlSearchParams.get('limit');
    const category = urlSearchParams.get('category');
    const minPrice = urlSearchParams.get('minPrice');
    const maxPrice = urlSearchParams.get('maxPrice');
    const sortBy = urlSearchParams.get('sortBy');

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Query parameter "q" is required' },
        { status: 400 }
      );
    }

    const searchParams: SearchParams = {
      query: query.trim(),
      limit: limit ? Math.min(parseInt(limit), 100) : 50,
      category: category || undefined,
      minPrice: minPrice ? Math.max(0, parseFloat(minPrice)) : undefined,
      maxPrice: maxPrice ? Math.max(0, parseFloat(maxPrice)) : undefined,
      sortBy: (sortBy as any) || 'relevance',
    };

    const productService = new ProductService();
    const result = await productService.searchProducts(searchParams);

    if (result.success && Array.isArray(result.data)) {
      // Get current user for saving search history
      const user = await getCurrentUser();

      // Save search results to database (async, don't wait)
      if (result.data.length > 0) {
        SearchHistoryService.saveSearchResults(
          searchParams.query,
          result.data,
          user?.userId,
          Date.now() // Simple search time measurement
        ).catch((error) => {
          console.error('Error saving search history:', error);
        });
      }

      return NextResponse.json({
        success: true,
        data: result.data,
        totalResults: result.data.length,
        source: result.source,
      });
    } else {
      console.error('Product search failed:', result.error);
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Unknown error occurred',
          data: [], // Ensure data is always an array
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        data: [], // Ensure data is always an array
      },
      { status: 500 }
    );
  }
}
