import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
import { SearchCategorizationService } from '@/services/searchCategorization';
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
    const categorizationService = new SearchCategorizationService();

    // Variables to track search results for history
    const allProducts: any[] = [];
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

        // Use intelligent categorization to determine search strategy
        const searchProducts = async () => {
          try {
            // Get intelligent search strategy
            console.log(`🧠 Analyzing search query: "${searchParams.query}"`);
            const searchStrategy = await categorizationService.categorizeSearch(
              searchParams.query
            );

            console.log(`🎯 Search Strategy:`, {
              category: searchStrategy.category.category,
              totalProducts: searchStrategy.totalProducts,
              enabledApis: searchStrategy.apiRecommendations
                .filter((rec) => rec.enabled)
                .map((rec) => `${rec.api}(${rec.productCount})`)
                .join(', '),
            });

            // Send categorization info to frontend
            controller.enqueue(
              new TextEncoder().encode(
                `data: ${JSON.stringify({
                  type: 'categorization',
                  category: searchStrategy.category.category,
                  strategy: searchStrategy.searchStrategy,
                  totalProducts: searchStrategy.totalProducts,
                  enabledApis: searchStrategy.apiRecommendations.filter(
                    (rec) => rec.enabled
                  ).length,
                })}\n\n`
              )
            );

            // Create API promises based on categorization
            const apiPromises: { [key: string]: Promise<unknown> } = {};

            for (const recommendation of searchStrategy.apiRecommendations) {
              if (recommendation.enabled && recommendation.productCount > 0) {
                switch (recommendation.api) {
                  case 'serpapi':
                    apiPromises.serpapi = productService.serpapi.searchProducts(
                      searchParams.query,
                      recommendation.productCount
                    );
                    break;
                  case 'rainforest':
                    apiPromises.rainforest =
                      productService.rainforest.searchProducts(
                        searchParams.query,
                        recommendation.productCount
                      );
                    break;
                  case 'ebay':
                    apiPromises.ebay = productService.ebay.searchProducts(
                      searchParams.query,
                      recommendation.productCount
                    );
                    break;
                  case 'poshmark':
                    apiPromises.poshmark =
                      productService.poshmark.searchProducts(
                        searchParams.query,
                        recommendation.productCount
                      );
                    break;
                  case 'farfetch':
                    apiPromises.farfetch =
                      productService.farfetch.searchProducts(
                        searchParams.query,
                        recommendation.productCount
                      );
                    break;
                  case 'target':
                    apiPromises.target = productService.target.searchProducts(
                      searchParams.query,
                      recommendation.productCount
                    );
                    break;
                  case 'sephora':
                    apiPromises.sephora = productService.sephora.searchProducts(
                      searchParams.query,
                      recommendation.productCount
                    );
                    break;
                }
              }
            }

            // Process API results dynamically based on categorization
            const processApiResult = (
              apiName: string,
              promise: Promise<unknown>
            ) => {
              return promise
                .then(async (result) => {
                  if (result.success && result.data) {
                    const normalizedProducts = productService.normalizeProducts(
                      result.data,
                      apiName
                    );
                    allProducts.push(...normalizedProducts);
                    controller.enqueue(
                      new TextEncoder().encode(
                        `data: ${JSON.stringify({
                          type: 'products',
                          source: apiName,
                          products: normalizedProducts,
                          count: normalizedProducts.length,
                        })}\n\n`
                      )
                    );
                    console.log(
                      `✅ Streamed ${normalizedProducts.length} ${apiName} products`
                    );
                  } else {
                    console.warn(
                      `⚠️ ${apiName} API unavailable:`,
                      result.error
                    );
                    controller.enqueue(
                      new TextEncoder().encode(
                        `data: ${JSON.stringify({ type: 'error', source: apiName, error: result.error })}\n\n`
                      )
                    );
                  }
                })
                .catch((error) => {
                  console.warn(`⚠️ ${apiName} API exception:`, error.message);
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({ type: 'error', source: apiName, error: error.message })}\n\n`
                    )
                  );
                });
            };

            // Process all enabled APIs
            const processingPromises = Object.entries(apiPromises).map(
              ([apiName, promise]) => processApiResult(apiName, promise)
            );

            // Wait for all enabled APIs to complete
            await Promise.allSettled(processingPromises);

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
