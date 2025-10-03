import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { SearchHistoryService } from '@/services/searchHistoryService';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const limit = searchParams.get('limit');

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Query parameter "q" is required' },
        { status: 400 }
      );
    }

    const result = await SearchHistoryService.getSearchResultsByQuery(
      query.trim(),
      user.userId,
      limit ? parseInt(limit) : 50
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        products: result.products,
        totalResults: result.products?.length || 0,
        query: query.trim(),
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'No saved results found for this query' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('Get search results by query error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
