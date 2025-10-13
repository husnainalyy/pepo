import { NextRequest, NextResponse } from 'next/server';
import { ChatService } from '@/services/chatService';
import { getUserFromRequest } from '@/lib/auth';

// GET /api/chats/[chatId] - Get specific chat with products
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { chatId } = await params;

    const result = await ChatService.getChatWithProducts(chatId, user.userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        chat: result.chat,
        products: result.products,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
        },
        {
          status:
            result.error === 'Chat not found or access denied' ? 404 : 500,
        }
      );
    }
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

// DELETE /api/chats/[chatId] - Delete specific chat
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { chatId } = await params;

    const result = await ChatService.deleteChat(chatId, user.userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Chat deleted successfully',
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
        },
        {
          status:
            result.error === 'Chat not found or access denied' ? 404 : 500,
        }
      );
    }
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
