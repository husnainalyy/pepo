import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { SearchHistoryService } from '@/services/searchHistoryService';

export async function GET(request: NextRequest) {
  try {
    // Get current user
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');

    // Fetch search history
    const result = await SearchHistoryService.getSearchHistory(
      user.userId,
      limit
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch search history' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      history: result.history || [],
    });
  } catch (error) {
    console.error('Error fetching search history:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
