import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { SearchHistoryService } from '@/services/searchHistoryService';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const result = await SearchHistoryService.getSearchHistory(user.userId, 20);

    if (result.success) {
      return NextResponse.json({
        success: true,
        history: result.history,
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to get search history' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Get search history error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
