'use client';

import type React from 'react';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Eye,
  DoorClosed as EyeClosed,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Show success toast and navigate to home
      toast.success('Login successful!');
      router.push('/');
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'An error occurred';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="h-screen w-full flex flex-col lg:flex-row items-stretch justify-between p-8">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2">
        <div className="max-w-2xl">
          {/* Logo */}
          <Image
            className="w-24 sm:w-28 h-auto"
            src="/Pepo.png"
            alt="Pepo Logo"
            width={96}
            height={40}
          />

          {/* Form Content */}
          <div className="mt-4">
            <div>
              <h1 className="font-inter-tight font-normal text-2xl leading-tight tracking-tight text-[#191919]">
                Welcome back!
              </h1>
              <p className="mt-2 text-[#19191980] text-md font-normal">
                Start exploring all of the universe with Pepo membership
              </p>
            </div>

            {/* Social Login Buttons */}
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <Button className="bg-white text-black shadow-xl hover:bg-white hover:text-black">
                {/* i have imng of google and apple */}
                <Image src="/google.png" alt="Google" width={40} height={40} />
                Continue with Google
              </Button>
              <Button className="bg-black text-white shadow-2xl hover:bg-black hover:text-white">
                <Image src="/apple.png" alt="Apple" width={40} height={40} />
                Continue with Apple
              </Button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="mt-8 sm:mt-10 space-y-5 lg:pr-20"
            >
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="block font-inter-tight font-normal text-md text-[#191919]"
                >
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="johnsmith@gmail.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full h-8 rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="block font-inter-tight font-normal text-md text-[#191919]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="**************************"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="w-full h-8 rounded-full px-4 pr-16 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 text-[#191919] hover:text-[#19191980] focus:outline-none"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    <div className="w-8 sm:w-10 h-4 sm:h-5">
                      {showPassword ? (
                        <EyeClosed className="w-full h-full" />
                      ) : (
                        <Eye className="w-full h-full" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center gap-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-28 sm:w-32 h-12 sm:h-14 lg:h-[55px] rounded-full font-normal font-inter-tight text-md hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    'Log in'
                  )}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-12 sm:w-14 lg:w-[55px] h-12 sm:h-14 lg:h-[55px] rounded-full flex items-center justify-center hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ArrowUpRight className="w-5 sm:w-6 h-5 sm:h-6" />
                </button>
              </div>
            </form>

            {/* Sign up link */}
            <div className="mt-10 sm:mt-12 lg:mt-16 text-base font-normal font-inter-tight text-[#191919]">
              Don&apos;t have an account?{' '}
              <Link
                href="/signup"
                className="text-[#F8AF43] underline hover:text-[#e9a032] transition-colors"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:block lg:w-1/2 relative overflow-hidden ">
        <Image
          className="w-full h-full "
          src="/auth.png"
          alt="Decorative background"
          width={1920}
          height={1080}
        />
      </div>
    </div>
  );
}
