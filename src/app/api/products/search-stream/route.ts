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
                  case 'perplexity':
                    // Special handling for Perplexity Search API + ScrapingBee - stream results in batches
                    apiPromises.perplexity = (async () => {
                      try {
                        // Get real product URLs from Perplexity Search API (NOT Chat API)
                        const urlsResponse =
                          await productService.perplexity.getCategorizedProductUrls(
                            searchParams.query
                          );

                        if (!urlsResponse.success || !urlsResponse.data) {
                          return {
                            success: false,
                            error:
                              urlsResponse.error ||
                              'Failed to get URLs from Perplexity Search API',
                            source: 'perplexity',
                          };
                        }

                        const urls = urlsResponse.data;

                        // Prepare URLs for scraping
                        const urlsToScrape = [
                          ...urls.luxury.map((u) => ({
                            ...u,
                            priceCategory: 'luxury' as const,
                          })),
                          ...urls.normal.map((u) => ({
                            ...u,
                            priceCategory: 'normal' as const,
                          })),
                          ...urls.cheap.map((u) => ({
                            ...u,
                            priceCategory: 'cheap' as const,
                          })),
                        ];

                        if (urlsToScrape.length === 0) {
                          return {
                            success: false,
                            error: 'No valid product URLs found',
                            source: 'perplexity',
                          };
                        }

                        console.log(
                          `   → Scraping ${urlsToScrape.length} real URLs in batches of 5...`
                        );

                        const allProducts: any[] = [];
                        const batchSize = 5;
                        const sentPerplexityLinks = new Set<string>();

                        const isValidUrl = (val: string) =>
                          /^https?:\/\//i.test(val || '');

                        const filterAndDedupe = (products: any[]) => {
                          const before = products.length;
                          const filtered = products.filter((p) => {
                            const hasPrice =
                              typeof p.price === 'number' && p.price > 0;
                            const hasImage =
                              typeof p.image === 'string' &&
                              p.image.length > 5 &&
                              isValidUrl(p.image);
                            if (!hasPrice || !hasImage) {
                              return false;
                            }
                            const linkNorm = (p.link || '')
                              .toLowerCase()
                              .split('?')[0];
                            if (!linkNorm) return false;
                            if (sentPerplexityLinks.has(linkNorm)) {
                              return false;
                            }
                            sentPerplexityLinks.add(linkNorm);
                            return true;
                          });
                          const after = filtered.length;
                          if (after !== before) {
                            console.log(
                              `   ↳ Perplexity batch filtered ${before - after} items (missing price/image or duplicate)`
                            );
                          }
                          return filtered;
                        };

                        // Scrape in batches and stream each batch
                        for (
                          let i = 0;
                          i < urlsToScrape.length;
                          i += batchSize
                        ) {
                          const batch = urlsToScrape.slice(i, i + batchSize);

                          const batchResponse =
                            await productService.scrapingbee.scrapeMultipleUrls(
                              batch,
                              batchSize
                            );

                          if (
                            batchResponse.success &&
                            batchResponse.data &&
                            batchResponse.data.length > 0
                          ) {
                            // Format products
                            const formattedProductsUnfiltered =
                              batchResponse.data.map((product: any) => ({
                                name: product.title,
                                description: product.description || '',
                                category: 'Fashion',
                                price: product.price, // keep undefined if missing for filtering
                                brand: product.brand || 'Unknown',
                                link: product.link,
                                image: product.image,
                                rating: product.rating || 0,
                                reviews: product.reviewCount || 0,
                                source: 'perplexity',
                                rawData: {
                                  priceCategory:
                                    product.priceCategory || 'normal',
                                  linkSource: 'perplexity_search_api',
                                  isDirectRetailerLink: true,
                                  retailerName:
                                    product.brand || 'Fashion Retailer',
                                },
                              }));

                            const formattedProducts = filterAndDedupe(
                              formattedProductsUnfiltered
                            );

                            if (formattedProducts.length) {
                              allProducts.push(...formattedProducts);

                              // 💾 Save this batch to database immediately (non-blocking)
                              try {
                                await connectDB();
                                for (const product of formattedProducts) {
                                  await Product.findOneAndUpdate(
                                    { link: product.link },
                                    product,
                                    { upsert: true, new: true }
                                  );
                                }
                                console.log(
                                  `   💾 Saved ${formattedProducts.length} products to DB`
                                );
                              } catch (dbError) {
                                console.error(
                                  '⚠️ Error saving batch to DB:',
                                  dbError
                                );
                              }

                              // 📤 Stream this batch immediately to frontend
                              controller.enqueue(
                                new TextEncoder().encode(
                                  `data: ${JSON.stringify({
                                    type: 'products',
                                    source: 'perplexity',
                                    products: formattedProducts,
                                    count: formattedProducts.length,
                                    batch: Math.floor(i / batchSize) + 1,
                                    totalBatches: Math.ceil(
                                      urlsToScrape.length / batchSize
                                    ),
                                  })}\n\n`
                                )
                              );
                            } else {
                              console.log(
                                '   ↳ No Perplexity products to stream this batch after filtering'
                              );
                            }
                          }

                          // Small delay between batches
                          if (i + batchSize < urlsToScrape.length) {
                            await new Promise((resolve) =>
                              setTimeout(resolve, 500)
                            );
                          }
                        }

                        console.log(
                          `   ✓ Scraped ${allProducts.length} products from real URLs`
                        );

                        return {
                          success: true,
                          data: allProducts,
                          source: 'perplexity',
                        };
                      } catch (error: any) {
                        console.error(
                          '❌ Perplexity Search API + ScrapingBee error:',
                          error
                        );
                        return {
                          success: false,
                          error:
                            error.message || 'Perplexity Search API failed',
                          source: 'perplexity',
                        };
                      }
                    })();
                    break;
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
                    // Special handling for Poshmark - stream results as they're scraped
                    apiPromises.poshmark = (async () => {
                      try {
                        console.log(`\n👗 POSHMARK: Fetching listings...`);

                        // Get URLs from Poshmark API
                        const urlsResponse =
                          await productService.poshmark.getPoshmarkUrls(
                            searchParams.query,
                            recommendation.productCount
                          );

                        if (!urlsResponse.success || !urlsResponse.data) {
                          return {
                            success: false,
                            error:
                              urlsResponse.error ||
                              'Failed to get Poshmark URLs',
                            source: 'poshmark',
                          };
                        }

                        const urls = urlsResponse.data;
                        const allProducts: any[] = [];
                        const batchSize = 3;

                        console.log(
                          `   → Scraping ${urls.length} URLs in batches of ${batchSize}...`
                        );

                        // Scrape in batches and stream each batch
                        for (let i = 0; i < urls.length; i += batchSize) {
                          const batch = urls.slice(i, i + batchSize);

                          const batchResponse =
                            await productService.scrapingbee.scrapeMultipleUrls(
                              batch,
                              batchSize // All at once in this batch
                            );

                          if (
                            batchResponse.success &&
                            batchResponse.data &&
                            batchResponse.data.length > 0
                          ) {
                            // Format products
                            const formattedProducts = batchResponse.data.map(
                              (product: any) => ({
                                name: product.title,
                                description: product.description || '',
                                category: 'Fashion',
                                price: product.price,
                                brand: product.brand || 'Poshmark',
                                link: product.link,
                                image: product.image,
                                rating: product.rating || 0,
                                reviews: product.reviewCount || 0,
                                source: 'poshmark',
                                rawData: {
                                  seller: 'Poshmark Seller',
                                  linkSource: 'poshmark_scraped',
                                  isDirectRetailerLink: true,
                                  retailerName: 'Poshmark',
                                },
                              })
                            );

                            allProducts.push(...formattedProducts);

                            // 💾 Save this batch to database immediately (non-blocking)
                            try {
                              await connectDB();
                              for (const product of formattedProducts) {
                                await Product.findOneAndUpdate(
                                  { link: product.link },
                                  product,
                                  { upsert: true, new: true }
                                );
                              }
                              console.log(
                                `   💾 Saved ${formattedProducts.length} Poshmark products to DB`
                              );
                            } catch (dbError) {
                              console.error(
                                '⚠️ Error saving Poshmark batch to DB:',
                                dbError
                              );
                            }

                            // 📤 Stream this batch immediately to frontend
                            controller.enqueue(
                              new TextEncoder().encode(
                                `data: ${JSON.stringify({
                                  type: 'products',
                                  source: 'poshmark',
                                  products: formattedProducts,
                                  count: formattedProducts.length,
                                  batch: Math.floor(i / batchSize) + 1,
                                  totalBatches: Math.ceil(
                                    urls.length / batchSize
                                  ),
                                })}\n\n`
                              )
                            );
                          }

                          // Small delay between batches to avoid overwhelming ScrapingBee
                          if (i + batchSize < urls.length) {
                            await new Promise((resolve) =>
                              setTimeout(resolve, 500)
                            );
                          }
                        }

                        console.log(
                          `   ✓ Scraped ${allProducts.length} products`
                        );

                        return {
                          success: true,
                          data: allProducts,
                          source: 'poshmark',
                        };
                      } catch (error: any) {
                        console.error(
                          '❌ Poshmark progressive scraping error:',
                          error
                        );
                        return {
                          success: false,
                          error: error.message || 'Poshmark scraping failed',
                          source: 'poshmark',
                        };
                      }
                    })();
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
                  const apiResult = result as any;
                  if (apiResult.success && apiResult.data) {
                    const normalizedProducts = productService.normalizeProducts(
                      apiResult.data,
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
                  } else {
                    console.log(`   ⚠️  ${apiName}: ${apiResult.error}`);
                    controller.enqueue(
                      new TextEncoder().encode(
                        `data: ${JSON.stringify({ type: 'error', source: apiName, error: apiResult.error })}\n\n`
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

            // Final summary
            console.log(
              `\n✅ COMPLETE: Found ${allProducts.length} total products\n`
            );

            // Save search history to database (products already saved in batches)
            try {
              await connectDB();

              // Get product IDs from database (already saved during streaming)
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

            // 🎉 Send completion signal immediately
            controller.enqueue(
              new TextEncoder().encode(
                `data: ${JSON.stringify({ type: 'complete', message: 'Search completed from all sources', totalProducts: allProducts.length })}\n\n`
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
