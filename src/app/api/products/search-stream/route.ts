import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/services/productService';
import { StreamingSearchService } from '@/services/streamingSearchService';
import { ChatService } from '@/services/chatService';
import { SearchParams } from '@/types/product';
import { getUserFromRequest } from '@/lib/auth';
import { RealtimeSearchIntegration } from '@/services/integrations/realtimeSearch';

// Background function to fetch and save more products
async function fetchAndSaveMoreProducts(
  chatId: string,
  userId: string,
  query: string,
  page: number
): Promise<number> {
  try {
    const realtimeSearch = new RealtimeSearchIntegration();
    const result = await realtimeSearch.searchProductsPaginated(query, {
      limit: 30,
      page,
    });

    if (result.success && result.data && result.data.length > 0) {
      // Find the search in the chat to add more products
      const chatResult = await ChatService.getChatWithProducts(chatId, userId);
      if (chatResult.success && chatResult.chat) {
        const latestSearch =
          chatResult.chat.searches[chatResult.chat.searches.length - 1];
        if (latestSearch) {
          const addResult = await ChatService.loadMoreProductsForSearch(
            chatId,
            latestSearch._id.toString(),
            userId,
            result.data
          );

          if (addResult.success) {
            return addResult.addedCount || 0;
          }
        }
      }
    }

    return 0;
  } catch (error) {
    console.error('Background fetch error:', error);
    return 0;
  }
}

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
      limit: Math.min(limit || 60, 100), // Default to 60 products as requested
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
            }
          } else {
            console.log(`📝 Using existing chat: ${currentChatId}`);
          }

          // Use the optimized streaming search service
          for await (const result of streamingSearchService.streamSearchOptimized(
            searchParams,
            deepSearch
          )) {
            // Send result to frontend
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
                          hasMoreProducts: true,
                          backgroundFetching: true,
                        })}\n\n`
                      )
                    );

                    // Start background fetch for next 30 products
                    fetchAndSaveMoreProducts(
                      currentChatId,
                      user.userId,
                      query.trim(),
                      2
                    )
                      .then((additionalCount) => {
                        console.log(
                          `🔄 Background fetch completed: ${additionalCount} additional products saved`
                        );
                      })
                      .catch((error) => {
                        console.error('Background fetch error:', error);
                      });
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
