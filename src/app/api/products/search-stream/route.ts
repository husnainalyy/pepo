import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
import { StreamingSearchService } from '@/services/streamingSearchService';
import { ChatService } from '@/services/chatService';
import { SearchParams } from '@/types/product';
import { getUserFromRequest } from '@/lib/auth';
import { RealtimeSearchIntegration } from '@/services/integrations/realtimeSearch';
import connectDB from '@/lib/mongodb';

// Background fetching removed - only 75 products as requested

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

    // Test database connection first
    let dbConnected = false;
    try {
      await connectDB();
      dbConnected = true;
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError);
      console.log(
        '🔄 Continuing without database - products will not be saved'
      );
      // Continue without database - products won't be saved but search will work
    }

    const body = await request.json();
    const {
      query,
      limit,
      category,
      minPrice,
      maxPrice,
      sortBy,
      chatId, // New parameter for existing chat
      createNewChat = false, // New parameter to force new chat creation
      deepSearch = false, // New parameter for deep search (includes SerpAPI)
    } = body;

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
      limit: Math.min(limit || 75, 100), // Default to 75 products as requested
      category,
      minPrice: minPrice ? Math.max(0, minPrice) : undefined,
      maxPrice: maxPrice ? Math.max(0, maxPrice) : undefined,
      sortBy: sortBy || 'relevance',
    };

    const streamingSearchService = new StreamingSearchService();
    const productService = new ProductService();

    // Variables to track search results for chat storage
    const allProducts: any[] = [];
    const searchStartTime = Date.now();
    let currentChatId = chatId;

    // Create a readable stream
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // If no chatId provided or createNewChat is true, create a new chat
          if (!currentChatId || createNewChat) {
            if (dbConnected) {
              console.log(
                `🆕 Creating new chat for user ${user.userId} with query: "${query.trim()}"`
              );
              const chatResult = await ChatService.createChat(
                user.userId,
                query.trim()
              );
              if (chatResult.success && chatResult.chatId) {
                currentChatId = chatResult.chatId;
                console.log(
                  `✅ Chat created successfully with ID: ${currentChatId}`
                );
                // Send chat creation info to frontend
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({
                      type: 'chat_created',
                      chatId: currentChatId,
                      title:
                        query.trim().length > 50
                          ? query.trim().substring(0, 47) + '...'
                          : query.trim(),
                    })}\n\n`
                  )
                );
              } else {
                console.error(`❌ Chat creation failed:`, chatResult.error);
                // Generate a temporary chat ID for offline mode
                currentChatId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                console.log(`🔄 Using temporary chat ID: ${currentChatId}`);
              }
            } else {
              // Generate a temporary chat ID for offline mode
              currentChatId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
              console.log(
                `🔄 Database offline - using temporary chat ID: ${currentChatId}`
              );
            }
          } else {
            console.log(`📝 Using existing chat: ${currentChatId}`);
          }

          // Use the regular streaming search service to get all 75 products
          for await (const result of streamingSearchService.streamSearch(
            searchParams,
            deepSearch
          )) {
            // Send result to frontend
            console.log(
              `📤 Sending to frontend:`,
              result.type,
              result.source || 'unknown',
              result.products?.length || 0,
              'products'
            );
            controller.enqueue(
              new TextEncoder().encode(`data: ${JSON.stringify(result)}\n\n`)
            );

            // Collect products for chat storage
            if (result.type === 'products' && result.products) {
              allProducts.push(...result.products);
            }

            // Handle completion
            if (result.type === 'complete') {
              // Save search to chat with pagination info
              if (currentChatId && allProducts.length > 0) {
                console.log(
                  `💾 Attempting to save ${allProducts.length} products to chat ${currentChatId}`
                );

                if (dbConnected) {
                  try {
                    const searchTime = Date.now() - searchStartTime;
                    const saveResult = await ChatService.addSearchToChat(
                      currentChatId,
                      user.userId,
                      query.trim(),
                      allProducts,
                      searchTime,
                      {
                        totalAvailableProducts: 1000, // Estimated total
                        currentPage: 1,
                        hasMoreProducts: true,
                        isBackgroundFetching: true,
                      }
                    );

                    if (saveResult.success) {
                      console.log(
                        `📊 Search added to chat ${currentChatId}: ${allProducts.length} products in ${searchTime}ms`
                      );

                      // Get the search ID from the saved search
                      const chatResult = await ChatService.getChatWithProducts(
                        currentChatId,
                        user.userId
                      );
                      let searchId = null;
                      if (chatResult.success && chatResult.chat) {
                        const latestSearch =
                          chatResult.chat.searches[
                            chatResult.chat.searches.length - 1
                          ];
                        if (latestSearch) {
                          searchId = latestSearch._id.toString();
                        }
                      }

                      // Send completion info to frontend
                      controller.enqueue(
                        new TextEncoder().encode(
                          `data: ${JSON.stringify({
                            type: 'search_complete',
                            chatId: currentChatId,
                            searchId: searchId,
                            productCount: allProducts.length,
                            searchTime,
                            hasMoreProducts: false,
                            backgroundFetching: false,
                          })}\n\n`
                        )
                      );

                      // No background fetching - only 75 products as requested
                    } else {
                      console.error(
                        '⚠️ Error saving search to chat:',
                        saveResult.error
                      );
                    }
                  } catch (dbError) {
                    console.error('⚠️ Error saving search to chat:', dbError);
                  }
                } else {
                  console.log(
                    `🔄 Database offline - skipping save for ${allProducts.length} products`
                  );

                  // Send completion info to frontend without database
                  const searchTime = Date.now() - searchStartTime;
                  controller.enqueue(
                    new TextEncoder().encode(
                      `data: ${JSON.stringify({
                        type: 'search_complete',
                        chatId: currentChatId,
                        searchId: null,
                        productCount: allProducts.length,
                        searchTime,
                        hasMoreProducts: false,
                        backgroundFetching: false,
                      })}\n\n`
                    )
                  );
                }
              } else {
                console.error(
                  `❌ Cannot save search - currentChatId: ${currentChatId}, products: ${allProducts.length}`
                );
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
