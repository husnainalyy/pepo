import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import User, { IUser } from '@/models/User';
import bcrypt from 'bcryptjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '6mb',
    },
  },
};

export async function PUT(request: Request) {
  try {
    const jwtUser = await getCurrentUser();

    if (!jwtUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const {
      fullName,
      email,
      phoneNumber,
      gender,
      age,
      newPassword,
      avatarUrl,
    } = body;
    if (avatarUrl) {
      console.log(
        'update-profile: received avatarUrl length =',
        avatarUrl.length
      );
    }

    await connectDB();

    // Get the current user from database
    const user = await User.findById(jwtUser.userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prepare update data
    const updateData: any = {};

    // Update full name if provided
    if (fullName !== undefined) {
      updateData.fullName = fullName || undefined;
    }

    // Update email if provided and different
    if (email && email !== user.email) {
      // Check if email is already taken by another user
      const existingUser = await User.findOne({
        email,
        _id: { $ne: jwtUser.userId },
      });
      if (existingUser) {
        return NextResponse.json(
          { error: 'Email is already taken' },
          { status: 400 }
        );
      }
      updateData.email = email;
    }

    // Update phone number if provided
    if (phoneNumber !== undefined) {
      updateData.phoneNumber = phoneNumber || undefined;
    }

    // Update gender if provided
    if (gender !== undefined) {
      updateData.gender = gender || undefined;
    }

    // Update age if provided
    if (age !== undefined) {
      updateData.age = age || undefined;
    }

    // Handle password change if new password is provided
    if (newPassword) {
      // Hash new password
      const saltRounds = 12;
      updateData.password = await bcrypt.hash(newPassword, saltRounds);
    }

    // Avatar URL (data URL or remote URL)
    if (avatarUrl !== undefined) {
      updateData.avatarUrl = avatarUrl || undefined;
    }

    // Update user in database
    const updatedUser = await User.findByIdAndUpdate(
      jwtUser.userId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return NextResponse.json(
        { error: 'Failed to update user' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        phoneNumber: updatedUser.phoneNumber,
        gender: updatedUser.gender,
        age: updatedUser.age,
        avatarUrl: updatedUser.avatarUrl,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);

    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error: ' + error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
