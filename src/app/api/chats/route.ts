import { NextRequest, NextResponse } from 'next/server';
import { ChatService } from '@/services/chatService';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const result = await ChatService.getUserChats(user.userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        chats: result.chats,
        totalChats: result.chats?.length || 0,
        totalSearches:
          result.chats?.reduce(
            (sum, chat) => sum + (chat.searches?.length || 0),
            0
          ) || 0,
        totalProducts:
          result.chats?.reduce(
            (sum, chat) => sum + (chat.totalProducts || 0),
            0
          ) || 0,
      });
    } else {
      return NextResponse.json({ error: result.error }, { status: 500 });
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
