import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { SearchHistoryService } from '@/services/searchHistoryService';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const searchHistoryId = params.id;

    if (!searchHistoryId) {
      return NextResponse.json(
        { error: 'Search history ID is required' },
        { status: 400 }
      );
    }

    const result = await SearchHistoryService.getSearchResults(
      searchHistoryId,
      user.userId
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        products: result.products,
        totalResults: result.products?.length || 0,
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to get search results' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Get search results error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const searchHistoryId = params.id;

    if (!searchHistoryId) {
      return NextResponse.json(
        { error: 'Search history ID is required' },
        { status: 400 }
      );
    }

    const result = await SearchHistoryService.deleteSearchHistory(
      searchHistoryId,
      user.userId
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Search history deleted successfully',
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to delete search history' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Delete search history error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
