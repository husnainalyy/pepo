import { NextRequest, NextResponse } from 'next/server';
import { ChatService } from '@/services/chatService';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string; searchId: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { chatId, searchId } = await params;

    // Get the specific search and its products
    const result = await ChatService.getChatWithProducts(chatId, user.userId);

    if (!result.success || !result.chat) {
      return NextResponse.json(
        { error: 'Chat not found or access denied' },
        { status: 404 }
      );
    }

    // Find the specific search within the chat
    const search = result.chat.searches.find(
      (s: any) => s._id.toString() === searchId
    );

    if (!search) {
      return NextResponse.json({ error: 'Search not found' }, { status: 404 });
    }

    // Get products for this specific search
    const searchProducts =
      result.products?.filter((product: any) => {
        // Convert both to strings for comparison
        const productIdStr = product.id;
        const searchProductIdsStr = search.products.map((id: any) =>
          id.toString()
        );
        return searchProductIdsStr.includes(productIdStr);
      }) || [];

    return NextResponse.json({
      success: true,
      search: {
        _id: search._id,
        query: search.query,
        productCount: search.productCount,
        searchTime: search.searchTime,
        createdAt: search.createdAt,
      },
      products: searchProducts,
      chat: {
        _id: result.chat._id,
        title: result.chat.title,
        createdAt: result.chat.createdAt,
      },
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
