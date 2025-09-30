import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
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

    const productService = new ProductService();

    // Variables to track search results for history
    let allProducts: any[] = [];
    const searchStartTime = Date.now();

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

            // Start all searches in parallel - maximized for quality results
            console.log(
              '🔍 Starting parallel search: SerpAPI (required) + Rainforest API (optional) + eBay API (optional) + Poshmark (optional) + Farfetch (optional) + Target (optional) + Sephora (optional)'
            );
            console.log(
              `📊 Targeting: ${limit} total products (30 Google Shopping + 20 Amazon + 20 eBay + 15 Poshmark + 20 Farfetch + 25 Target + 30 Sephora)`
            );

            const serpapiPromise = productService.serpapi.searchProducts(
              searchParams.query,
              30
            );
            const rainforestPromise = productService.rainforest.searchProducts(
              searchParams.query,
              20
            );
            const ebayPromise = productService.ebay.searchProducts(
              searchParams.query,
              20
            );
            const poshmarkPromise = productService.poshmark.searchProducts(
              searchParams.query,
              15
            );
            const farfetchPromise = productService.farfetch.searchProducts(
              searchParams.query,
              20
            );
            const targetPromise = productService.target.searchProducts(
              searchParams.query,
              25
            );
            const sephoraPromise = productService.sephora.searchProducts(
              searchParams.query,
              30
            );

            // Process SerpAPI results when ready (Google Shopping)
            serpapiPromise
              .then(async (serpapiResult) => {
                if (serpapiResult.success && serpapiResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    serpapiResult.data,
                    'serpapi'
                  );
                  allProducts.push(...normalizedProducts);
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
                  allProducts.push(...normalizedProducts);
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

            // Process eBay API results when ready
            ebayPromise
              .then(async (ebayResult) => {
                if (ebayResult.success && ebayResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    ebayResult.data,
                    'ebay'
                  );
                  allProducts.push(...normalizedProducts);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'ebay',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} eBay products`
                  );
                } else {
                  // Log error but don't send to frontend (eBay is optional)
                  console.warn('⚠️ eBay API unavailable:', ebayResult.error);
                }
              })
              .catch((error) => {
                // Log error but don't send to frontend (eBay is optional)
                console.warn('⚠️ eBay API exception:', error.message);
              });

            // Process Poshmark API results when ready
            poshmarkPromise
              .then(async (poshmarkResult) => {
                if (poshmarkResult.success && poshmarkResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    poshmarkResult.data,
                    'poshmark'
                  );
                  allProducts.push(...normalizedProducts);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'poshmark',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Poshmark products`
                  );
                } else {
                  // Log error but don't send to frontend (Poshmark is optional)
                  console.warn(
                    '⚠️ Poshmark API unavailable:',
                    poshmarkResult.error
                  );
                }
              })
              .catch((error) => {
                // Log error but don't send to frontend (Poshmark is optional)
                console.warn('⚠️ Poshmark API exception:', error.message);
              });

            // Process Farfetch API results when ready
            farfetchPromise
              .then(async (farfetchResult) => {
                if (farfetchResult.success && farfetchResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    farfetchResult.data,
                    'farfetch'
                  );
                  allProducts.push(...normalizedProducts);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'farfetch',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Farfetch products`
                  );
                } else {
                  // Log error but don't send to frontend (Farfetch is optional)
                  console.warn(
                    '⚠️ Farfetch API unavailable:',
                    farfetchResult.error
                  );
                }
              })
              .catch((error) => {
                // Log error but don't send to frontend (Farfetch is optional)
                console.warn('⚠️ Farfetch API exception:', error.message);
              });

            // Process Target API results when ready
            targetPromise
              .then(async (targetResult) => {
                if (targetResult.success && targetResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    targetResult.data,
                    'target'
                  );
                  allProducts.push(...normalizedProducts);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'target',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Target products`
                  );
                } else {
                  console.warn(
                    '⚠️ Target API unavailable:',
                    targetResult.error
                  );
                }
              })
              .catch((error) => {
                console.warn('⚠️ Target API exception:', error.message);
              });

            // Process Sephora API results when ready
            sephoraPromise
              .then(async (sephoraResult) => {
                if (sephoraResult.success && sephoraResult.data) {
                  const normalizedProducts = productService.normalizeProducts(
                    sephoraResult.data,
                    'sephora'
                  );
                  allProducts.push(...normalizedProducts);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'products',
                        source: 'sephora',
                        products: normalizedProducts,
                        count: normalizedProducts.length,
                      })}\n\n`
                    )
                  );
                  console.log(
                    `✅ Streamed ${normalizedProducts.length} Sephora products`
                  );
                } else {
                  console.warn(
                    '⚠️ Sephora API unavailable:',
                    sephoraResult.error
                  );
                }
              })
              .catch((error) => {
                console.warn('⚠️ Sephora API exception:', error.message);
              });

            // Wait for all to complete
            await Promise.allSettled([
              serpapiPromise,
              rainforestPromise,
              ebayPromise,
              poshmarkPromise,
              farfetchPromise,
              targetPromise,
              sephoraPromise,
            ]);

            // Save search history to database
            try {
              await connectDB();

              // Save products to database
              const productIds = [];
              for (const product of allProducts) {
                const savedProduct = await Product.findOneAndUpdate(
                  { link: product.link },
                  product,
                  { upsert: true, new: true }
                );
                productIds.push(savedProduct._id);
              }

              // Save search history
              const searchTime = Date.now() - searchStartTime;
              await SearchHistory.create({
                query: searchParams.query,
                results: productIds,
                totalResults: allProducts.length,
                searchTime,
                userId: user.userId,
              });

              console.log(
                `💾 Saved search history for user ${user.email}: ${allProducts.length} products`
              );
            } catch (dbError) {
              console.error('Error saving search history:', dbError);
            }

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
