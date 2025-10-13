import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { SearchHistoryService } from '@/services/searchHistoryService';

export async function DELETE() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const result = await SearchHistoryService.clearSearchHistory(user.userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'All search history cleared successfully',
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to clear search history' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Clear search history error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
