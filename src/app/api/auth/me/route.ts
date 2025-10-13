import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import User, { IUser } from '@/models/User';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

export async function GET() {
  try {
    const jwtUser = await getCurrentUser();

    if (!jwtUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Load full user profile to include optional fields
    await connectDB();
    const dbUser = await User.findById(jwtUser.userId).lean<IUser | null>();

    return NextResponse.json({
      success: true,
      user: {
        id: jwtUser.userId,
        email: jwtUser.email,
        fullName: dbUser?.fullName ?? null,
        phoneNumber: dbUser?.phoneNumber ?? null,
        gender: dbUser?.gender ?? null,
        age: dbUser?.age ?? null,
        avatarUrl: dbUser?.avatarUrl ?? null,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
