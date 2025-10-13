'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Eye,
  DoorClosed as EyeClosed,
  ArrowUpRight,
  Loader2,
  Camera,
  LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface User {
  id: string;
  email: string;
  fullName?: string;
  phoneNumber?: string;
  gender?: string;
  age?: number;
  avatarUrl?: string | null;
}

export default function MyAccountPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    gender: '',
    age: '',
    phoneNumber: '',
    newPassword: '',
    avatarUrl: '',
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Fetch user data on component mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch(`/api/auth/me?t=${Date.now()}`);
        const data = await response.json();

        if (response.ok && data.success) {
          setUser(data.user);
          setFormData({
            fullName: data.user.fullName || '',
            email: data.user.email,
            gender: data.user.gender || '',
            age: data.user.age?.toString() || '',
            phoneNumber: data.user.phoneNumber || '',
            newPassword: '',
            avatarUrl: data.user.avatarUrl || '',
          });
          setAvatarPreview(data.user.avatarUrl || null);
        } else {
          toast.error('Failed to load user data');
          router.push('/login');
        }
      } catch (error) {
        toast.error('Failed to load user data');
        router.push('/login');
      }
    };

    fetchUser();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updateData: any = {
        fullName: formData.fullName,
        email: formData.email,
        gender: formData.gender,
        age: formData.age ? parseInt(formData.age) : undefined,
        phoneNumber: formData.phoneNumber,
        avatarUrl: formData.avatarUrl || undefined,
      };

      if (formData.newPassword) {
        updateData.newPassword = formData.newPassword;
      }

      const response = await fetch('/api/auth/update-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Update failed');
      }

      toast.success('Profile updated successfully!');

      // Clear password field after successful update
      setFormData((prev) => ({
        ...prev,
        newPassword: '',
      }));
      if (data?.user) {
        setUser(data.user);
        if (data.user.avatarUrl) setAvatarPreview(data.user.avatarUrl);
      }
      // Keep preview in sync
      setAvatarPreview((prev) => formData.avatarUrl || prev);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'An error occurred';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Limit ~2MB for safety
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please choose an image smaller than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setAvatarPreview(result);
      setFormData((prev) => ({ ...prev, avatarUrl: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      toast.success('Logged out successfully!');
      router.push('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen w-full bg-[#FFFEF8] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F8AF43]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#FFFEF8] px-4 py-6 sm:p-8">
      <div className="w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 sm:mb-8">
          <img className="w-24 h-auto" src="/Pepo.png" alt="Pepo Logo" />
          {/* <div className="flex items-center gap-3">
            <Button
              onClick={handleLogout}
              className="bg-white text-black border border-gray-300 hover:bg-gray-50 px-4 py-2 rounded-lg"
            >
              Logout
            </Button>
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-black font-semibold">
              {user.email.charAt(0).toUpperCase()}
            </div>
          </div> */}
        </div>

        {/* Main Content */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="font-inter-tight font-normal text-2xl leading-tight tracking-tight text-[#191919] mb-6 sm:mb-8">
            Welcome to your profile
          </h1>

          {/* Profile Avatar Section */}
          <div className="flex justify-center mb-6 sm:mb-8">
            <div className="relative">
              {avatarPreview || user.avatarUrl ? (
                <img
                  src={avatarPreview || (user.avatarUrl as string)}
                  alt="Avatar preview"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#F8AF43] rounded-full flex items-center justify-center text-white text-2xl font-semibold">
                  {user.email.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="absolute -bottom-1 -right-1 w-7 h-7 sm:w-8 sm:h-8 bg-white rounded-lg border-2 border-gray-300 flex items-center justify-center hover:bg-gray-50 cursor-pointer">
                <Camera className="w-4 h-4 text-gray-600" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarSelect}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="flex flex-col w-full items-center justify-between">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 w-full max-w-md sm:max-w-lg"
          >
            <div className="space-y-2">
              <label
                htmlFor="fullName"
                className="block font-inter-tight font-normal text-md text-[#191919] text-left"
              >
                Full name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Name Surname"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full h-10 rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block font-inter-tight font-normal text-md text-[#191919] text-left"
              >
                E-mail
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="namesurname@gmail.com"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full h-10 rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="phoneNumber"
                className="block font-inter-tight font-normal text-md text-[#191919] text-left"
              >
                Phone number
              </label>
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                placeholder="+1 (123) 123-456"
                value={formData.phoneNumber}
                onChange={handleChange}
                className="w-full h-10 rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="newPassword"
                className="block font-inter-tight font-normal text-md text-[#191919] text-left"
              >
                Change password
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="**************************"
                  value={formData.newPassword}
                  onChange={handleChange}
                  className="w-full h-10 rounded-full px-4 pr-16 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#191919] hover:text-[#19191980] focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <div className="w-8 h-4">
                    {showPassword ? (
                      <EyeClosed className="w-full h-full" />
                    ) : (
                      <Eye className="w-full h-full" />
                    )}
                  </div>
                </button>
              </div>
            </div>

            {/* Notifications Checkbox */}
            <div className="flex items-center gap-3 pt-2">
              <div className="relative flex-shrink-0 mt-1">
                <input
                  type="checkbox"
                  id="notifications"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  className="w-4 h-4 border-2 border-[#191919] bg-white appearance-none outline-none focus:ring-2 focus:ring-[#F8AF43] rounded-none peer cursor-pointer"
                />
                <svg
                  className="absolute left-0 top-0 w-5 h-5 pointer-events-none hidden peer-checked:block"
                  viewBox="0 0 23 23"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 12L10 16L17 8"
                    stroke="#191919"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <label
                htmlFor="notifications"
                className="font-inter-tight font-normal text-base leading-tight text-[#191919] cursor-pointer"
              >
                Notify me on updates
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 w-full">
              <button
                type="button"
                className="bg-white border-2 border-[#F8AF43] text-[#F8AF43] w-full sm:w-28 h-10 rounded-full font-normal font-inter-tight text-md hover:bg-[#F8AF43] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-[#F8AF43] w-full sm:w-32 h-10 rounded-full font-normal font-inter-tight text-md hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  'Save changes'
                )}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-[#F8AF43] w-12 h-10 rounded-full flex items-center justify-center hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed self-center sm:self-auto"
              >
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
