import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
import { StreamingSearchService } from '@/services/streamingSearchService';
import { SearchParams } from '@/types/product';
import { getUserFromRequest } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import SearchHistory from '@/models/SearchHistory';
import Product from '@/models/Product';

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { query, limit, category, minPrice, maxPrice, sortBy } = body;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Query is required and must be a non-empty string',
          data: [],
        },
        { status: 400 }
      );
    }

    const searchParams: SearchParams = {
      query: query.trim(),
      limit: Math.min(limit || 50, 100),
      category,
      minPrice: minPrice ? Math.max(0, minPrice) : undefined,
      maxPrice: maxPrice ? Math.max(0, maxPrice) : undefined,
      sortBy: sortBy || 'relevance',
    };

    const streamingSearchService = new StreamingSearchService();
    const productService = new ProductService();

    // Variables to track search results for history
    const allProducts: any[] = [];
    const searchStartTime = Date.now();

    // Create a readable stream
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Use the new streaming search service
          for await (const result of streamingSearchService.streamSearch(
            searchParams
          )) {
            // Send result to frontend
            controller.enqueue(
              new TextEncoder().encode(`data: ${JSON.stringify(result)}\n\n`)
            );

            // Collect products for database storage
            if (result.type === 'products' && result.products) {
              allProducts.push(...result.products);

              // Save products to database immediately (non-blocking)
              try {
                await connectDB();
                for (const product of result.products) {
                  await Product.findOneAndUpdate(
                    { link: product.link },
                    product,
                    { upsert: true, new: true }
                  );
                }
                console.log(
                  `💾 Saved ${result.products.length} products to DB`
                );
              } catch (dbError) {
                console.error('⚠️ Error saving products to DB:', dbError);
              }
            }

            // Handle completion
            if (result.type === 'complete') {
              // Save search history to database
              try {
                await connectDB();

                // Get product IDs from database
                const productIds = [];
                for (const product of allProducts) {
                  const existingProduct = await Product.findOne({
                    link: product.link,
                  });
                  if (existingProduct) {
                    productIds.push(existingProduct._id);
                  }
                }

                // Save search history record
                const searchTime = Date.now() - searchStartTime;
                await SearchHistory.create({
                  query: searchParams.query,
                  results: productIds,
                  totalResults: allProducts.length,
                  searchTime,
                  userId: user.userId,
                });

                console.log(
                  `📊 Search history saved: ${allProducts.length} products in ${searchTime}ms`
                );
              } catch (dbError) {
                console.error('⚠️ Error saving search history:', dbError);
              }

              controller.close();
              return;
            }

            // Handle errors
            if (result.type === 'error') {
              console.error('Search error:', result.error);
              controller.close();
              return;
            }
          }
        } catch (error) {
          console.error('Streaming search error:', error);
          controller.enqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify({ type: 'error', error: error instanceof Error ? error.message : 'Unknown error' })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        data: [],
      },
      { status: 500 }
    );
  }
}
