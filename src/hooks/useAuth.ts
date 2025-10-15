'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  fullName?: string;
  phoneNumber?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        console.log('🔄 Fetching user profile...');
        setAuthState((prev) => ({ ...prev, loading: true, error: null }));

        const response = await fetch('/api/user/profile');

        if (response.ok) {
          const data = await response.json();
          console.log('✅ User authenticated:', data.user?.email);
          setAuthState({
            user: data.user,
            loading: false,
            error: null,
          });
        } else if (response.status === 401) {
          // User is not authenticated
          console.log('❌ User not authenticated (401)');
          setAuthState({
            user: null,
            loading: false,
            error: null,
          });
        } else {
          throw new Error('Failed to fetch user profile');
        }
      } catch (error) {
        console.error('Auth error:', error);
        setAuthState({
          user: null,
          loading: false,
          error:
            error instanceof Error ? error.message : 'Authentication failed',
        });
      }
    };

    fetchUser();
  }, []);

  const logout = async () => {
    try {
      console.log('🔄 Logging out...');
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        console.log('✅ Logout successful, clearing user state');
        setAuthState({
          user: null,
          loading: false,
          error: null,
        });
        router.push('/');
      } else {
        throw new Error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
      setAuthState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Logout failed',
      }));
    }
  };

  return {
    ...authState,
    logout,
  };
}
