import { NextRequest, NextResponse } from 'next/server';
import { ChatService } from '@/services/chatService';
import { RealtimeSearchIntegration } from '@/services/integrations/realtimeSearch';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { chatId, searchId, query } = body;

    console.log('🔄 Load More Request:', { chatId, searchId, query });

    if (!chatId || !searchId || !query) {
      console.error('❌ Missing required parameters:', {
        chatId,
        searchId,
        query,
      });
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Get the current search to determine the next page
    const chatResult = await ChatService.getChatWithProducts(
      chatId,
      user.userId
    );
    if (!chatResult.success || !chatResult.chat) {
      return NextResponse.json(
        { error: 'Chat not found or access denied' },
        { status: 404 }
      );
    }

    const search = chatResult.chat.searches.find(
      (s: any) => s._id.toString() === searchId
    );
    if (!search) {
      return NextResponse.json({ error: 'Search not found' }, { status: 404 });
    }

    const nextPage = search.currentPage + 1;
    console.log(`🔄 Loading page ${nextPage} for search "${search.query}"`);

    // Fetch more products from Realtime Search API
    const realtimeSearch = new RealtimeSearchIntegration();
    const result = await realtimeSearch.searchProductsPaginated(query, {
      limit: 30,
      page: nextPage,
    });

    if (!result.success || !result.data) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch more products' },
        { status: 500 }
      );
    }

    // Add products to the existing search
    const addResult = await ChatService.loadMoreProductsForSearch(
      chatId,
      searchId,
      user.userId,
      result.data
    );

    if (!addResult.success) {
      return NextResponse.json(
        { error: addResult.error || 'Failed to save more products' },
        { status: 500 }
      );
    }

    // Get updated search info to determine if there are more products
    const updatedChatResult = await ChatService.getChatWithProducts(
      chatId,
      user.userId
    );
    const updatedSearch = updatedChatResult.chat?.searches.find(
      (s: any) => s._id.toString() === searchId
    );

    return NextResponse.json({
      success: true,
      addedCount: addResult.addedCount,
      hasMore: updatedSearch?.hasMoreProducts || false,
      currentPage: updatedSearch?.currentPage || nextPage,
    });
  } catch (error) {
    console.error('Load more products error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
