'use client';

import type React from 'react';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Eye,
  DoorClosed as EyeClosed,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { toast } from 'sonner';

export default function SignupPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    gender: '',
    age: '',
    password: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validation
      if (formData.password !== formData.confirmPassword) {
        throw new Error('Passwords do not match');
      }

      if (!termsAccepted) {
        throw new Error('Please accept the Terms & Policy');
      }

      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          gender: formData.gender,
          age: formData.age,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Show success toast and navigate to home
      toast.success('Account created successfully!');
      router.push('/');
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

  return (
    <div className="min-h-screen w-full bg-[#FFFEF8] flex flex-col lg:flex-row items-stretch justify-between p-8">
      {/* Left Side - Form */}
      <div className="w-full lg:w-3/5 ">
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
          <div className="">
            <div>
              <h1 className="font-inter-tight font-normal text-2xl  leading-tight tracking-tight text-[#191919]">
                Sign up to your account
              </h1>
              <p className="mt-2 text-[#19191980] text-md  font-normal">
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
              <Button className="bg-black text-white shadow-xl hover:bg-black hover:text-white">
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
                  className="block font-inter-tight font-normal text-md  text-[#191919]"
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
                  className="w-full h-8  rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base  focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                />
              </div>

              {/* Gender and Age Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="gender"
                    className="block font-inter-tight font-normal text-md  text-[#191919]"
                  >
                    Choose your gender
                  </label>
                  <div className="relative">
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                      className="w-full h-8  rounded-full px-4 pr-12 border-2 border-[#191919] font-inter-tight text-base  text-[#191919] placeholder:text-[#19191980] bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                    >
                      <option value="" disabled>
                        Gender
                      </option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    <svg
                      className="pointer-events-none absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 w-3 h-3 text-[#191919]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 22 11"
                      aria-hidden="true"
                    >
                      <path d="M1 1l10 9 10-9" />
                    </svg>
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="age"
                    className="block font-inter-tight font-normal text-md  text-[#191919]"
                  >
                    Age
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    min={0}
                    placeholder="18"
                    value={formData.age}
                    onChange={handleChange}
                    required
                    className="w-full h-8  rounded-full px-4 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base  focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="block font-inter-tight font-normal text-md  text-[#191919]"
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
                    className="w-full h-8  rounded-full px-4 pr-16 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base  focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4  top-1/2 -translate-y-1/2 text-[#191919] hover:text-[#19191980] focus:outline-none"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    <div className="w-8  h-4 ">
                      {showPassword ? (
                        <EyeClosed className="w-full h-full" />
                      ) : (
                        <Eye className="w-full h-full" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirmPassword"
                  className="block font-inter-tight font-normal text-md  text-[#191919]"
                >
                  Repeat your password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="**************************"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    className="w-full h-8  rounded-full px-4 pr-16 border-2 border-[#191919] placeholder:text-[#19191980] font-inter-tight text-base  focus:outline-none focus:ring-2 focus:ring-[#F8AF43]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4  top-1/2 -translate-y-1/2 text-[#191919] hover:text-[#19191980] focus:outline-none"
                    aria-label={
                      showConfirmPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    <div className="w-8 sm:w-10 h-4 sm:h-5">
                      {showConfirmPassword ? (
                        <EyeClosed className="w-full h-full" />
                      ) : (
                        <Eye className="w-full h-full" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-center gap-3 sm:gap-4 pt-2">
                <div className="relative flex-shrink-0 mt-1">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="w-4 h-4  border-2 border-[#191919] bg-white appearance-none outline-none focus:ring-2 focus:ring-[#F8AF43] rounded-none peer cursor-pointer"
                  />
                  <svg
                    className="absolute left-0 top-0 w-5 h-5  pointer-events-none hidden peer-checked:block"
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
                  htmlFor="terms"
                  className="font-inter-tight font-normal text-base  leading-tight underline text-[#19191980] cursor-pointer"
                >
                  I agree to the Terms & Policy
                </label>
              </div>

              {/* Submit Button */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-28  h-8  rounded-full font-normal font-inter-tight text-md  hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    'Sign up'
                  )}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-12  h-8  rounded-full flex items-center justify-center hover:bg-[#e9a032] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ArrowUpRight className="w-5 sm:w-6 h-5 sm:h-6" />
                </button>
              </div>
            </form>

            {/* Login link */}
            <div className="mt-10 sm:mt-12 text-base  font-normal font-inter-tight text-[#191919]">
              Already have an account?{' '}
              <Link
                href="/login"
                className="text-[#F8AF43] underline hover:text-[#e9a032] transition-colors"
              >
                Log in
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
