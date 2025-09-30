import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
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

    const productService = new ProductService();

    // Create a readable stream
    const stream = new ReadableStream({
      start(controller) {
        // Send initial response
        controller.enqueue(
          new TextEncoder().encode(
            `data: ${JSON.stringify({ type: 'start', message: 'Starting search...' })}\n\n`
          )
        );

        // Call both SerpAPI and Rainforest API in parallel
        const searchProducts = async () => {
          try {
            const limit = Math.min(searchParams.limit || 50, 100);

            // Start both searches in parallel - maximized for quality results
            console.log(
              '🔍 Starting parallel search: SerpAPI (required) + Rainforest API (optional)'
            );
            console.log(
              `📊 Targeting: ${limit} total products (15 Google Shopping + 25 Amazon)`
            );

            const serpapiPromise = productService.serpapi.searchProducts(
              searchParams.query,
              15
            );
            const rainforestPromise = productService.rainforest.searchProducts(
              searchParams.query,
              25
            );

            // Process SerpAPI results when ready (Google Shopping)
            serpapiPromise
              .then(async (serpapiResult) => {
                if (serpapiResult.success && serpapiResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    serpapiResult.data,
                    'serpapi'
                  );
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'serpapi',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Google Shopping products`
                  );
                } else {
                  console.error('SerpAPI error:', serpapiResult.error);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({ type: 'error', source: 'serpapi', error: serpapiResult.error })}\n\n`
                    )
                  );
                }
              })
              .catch((error) => {
                console.error('SerpAPI exception:', error);
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({ type: 'error', source: 'serpapi', error: error.message })}\n\n`
                  )
                );
              });

            // Process Rainforest API results when ready (Amazon)
            rainforestPromise
              .then(async (rainforestResult) => {
                if (rainforestResult.success && rainforestResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    rainforestResult.data,
                    'rainforest'
                  );
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'rainforest',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Amazon products (Rainforest API)`
                  );
                } else {
                  // Log error but don't send to frontend (Rainforest is optional)
                  console.warn(
                    '⚠️ Rainforest API unavailable:',
                    rainforestResult.error
                  );
                }
              })
              .catch((error) => {
                // Log error but don't send to frontend (Rainforest is optional)
                console.warn('⚠️ Rainforest API exception:', error.message);
              });

            // Wait for both to complete
            await Promise.allSettled([serpapiPromise, rainforestPromise]);

            // Send completion signal
            controller.enqueue(
              new TextEncoder().encode(
                `data: ${JSON.stringify({ type: 'complete', message: 'Search completed from all sources' })}\n\n`
              )
            );

            controller.close();
          } catch (error) {
            console.error('Search error:', error);
            controller.enqueue(
              new TextEncoder().encode(
                `data: ${JSON.stringify({ type: 'error', error: error instanceof Error ? error.message : 'Unknown error' })}\n\n`
              )
            );
            controller.close();
          }
        };

        searchProducts();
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
