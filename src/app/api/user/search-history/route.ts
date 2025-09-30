import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import SearchHistory from '@/models/SearchHistory';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    await connectDB();

    const history = await SearchHistory.find({ userId: user.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('query totalResults searchTime createdAt')
      .lean();

    return NextResponse.json({
      success: true,
      history,
    });
  } catch (error) {
    console.error('Get search history error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
