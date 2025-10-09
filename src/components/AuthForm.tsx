'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Loader2,
  LogIn,
  UserPlus,
  ArrowUpRight,
  Eye,
  EyeClosed,
} from 'lucide-react';
interface AuthFormProps {
  onSuccess: () => void;
}

export default function AuthForm({ onSuccess }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    gender: '',
    age: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Basic client-side validation for signup
      if (!isLogin && formData.password !== formData.confirmPassword) {
        setLoading(false);
        return setError('Passwords do not match');
      }

      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
      const body = isLogin
        ? { email: formData.email, password: formData.password }
        : { email: formData.email, password: formData.password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Success! Call the onSuccess callback
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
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
    <div className="p-[50px] h-screen w-screen justify-between flex">
      <div className="w-[750px]">
        <img
          className="w-[102.23828125px] h-[46.58203125px]"
          src="/Pepo.png"
          alt=""
        />
        <div className="mt-[118px] flex flex-col items-start">
          <div>
            <div className="font-inter-tight font-normal not-italic text-[31px] leading-[100%] tracking-[-0.03em] text-[#191919]">
              {isLogin
                ? 'Sign in to your dashboard'
                : 'Sign up to your dashboard'}
            </div>
            <div className="text-start text-[#19191980] text-[21px] font-normal">
              {isLogin
                ? 'Start exploring all of the universe with Pepo memdership'
                : 'Start exploring all of the universe with Pepo memdership'}
            </div>
          </div>
          <div className="mt-[58px]">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="font-inter-tight font-normal not-italic text-[21px] leading-[100%] tracking-[-0.03em] text-[#191919]"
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
                  className="my-[20px] w-[750px] h-[55px] rounded-[35px] gap-[10px] opacity-100 border-2 border-[#191919] pt-[25px] pr-[35px] pb-[25px] pl-[35px] placeholder:text-[#19191980] font-inter-tight placeholder:font-inter-tight placeholder:text-[21px] text-[21px]"
                />
              </div>

              {/* Gender and Age (signup only) */}
              {!isLogin && (
                <div className="my-[20px] w-[750px] flex gap-[20px]">
                  <div className="flex-1">
                    <label
                      htmlFor="gender"
                      className="font-inter-tight font-normal not-italic text-[21px] leading-[100%] tracking-[-0.03em] text-[#191919]"
                    >
                      Gender
                    </label>
                    <div className="relative">
                      <select
                        id="gender"
                        name="gender"
                        value={formData.gender}
                        onChange={(e) =>
                          setFormData({ ...formData, gender: e.target.value })
                        }
                        required={!isLogin}
                        className="mt-[10px]  w-full h-[55px] rounded-[35px] gap-[10px] opacity-100 border-2 border-[#191919] pr-[45px] pl-[35px] font-inter-tight text-[21px] text-[#191919] placeholder:text-[#19191980] bg-white appearance-none"
                      >
                        <option value="" disabled>
                          Gender
                        </option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <svg
                        className="pointer-events-none absolute right-[15px] top-[60%] -translate-y-1/2 w-[22px] h-[11px] opacity-100 rotate-0 text-[#191919]"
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
                  <div className="flex-1">
                    <label
                      htmlFor="age"
                      className="font-inter-tight font-normal not-italic text-[21px] leading-[100%] tracking-[-0.03em] text-[#191919]"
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
                      onChange={(e) =>
                        setFormData({ ...formData, age: e.target.value })
                      }
                      required={!isLogin}
                      className="mt-[10px] w-full h-[55px] rounded-[35px] gap-[10px] opacity-100 border-2 border-[#191919] pt-[25px] pr-[35px] pb-[25px] pl-[35px] placeholder:text-[#19191980] font-inter-tight placeholder:font-inter-tight placeholder:text-[21px] text-[21px]"
                    />
                  </div>
                </div>
              )}

              <label
                htmlFor="password"
                className="font-inter-tight font-normal not-italic text-[21px] leading-[100%] tracking-[-0.03em] text-[#191919]"
              >
                Password
              </label>
              <div className="relative my-[20px] w-[750px]">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="**************************"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full h-[55px] rounded-[35px] gap-[10px] opacity-100 border-2 border-[#191919] pt-[25px] pr-[60px] pb-[25px] pl-[35px] placeholder:text-[#19191980] font-inter-tight placeholder:font-inter-tight placeholder:text-[21px] text-[21px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-[15px] top-1/2 -translate-y-1/2 text-[#19191980] hover:text-[#191919] focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <div className="w-[41px] h-[18px]">
                      <EyeClosed className=" text-[#191919] w-full " />
                    </div>
                  ) : (
                    <div className="w-[41px] h-[18px]">
                      <Eye className=" text-[#191919] w-full " />
                    </div>
                  )}
                </button>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
              {!isLogin && (
                <>
                  <label
                    htmlFor="confirmPassword"
                    className="font-inter-tight font-normal not-italic text-[21px] leading-[100%] tracking-[-0.03em] text-[#191919]"
                  >
                    Repeat your password
                  </label>
                  <div className="relative my-[20px] w-[750px]">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="**************************"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required={!isLogin}
                      className="w-full h-[55px] rounded-[35px] gap-[10px] opacity-100 border-2 border-[#191919] pt-[25px] pr-[60px] pb-[25px] pl-[35px] placeholder:text-[#19191980] font-inter-tight placeholder:font-inter-tight placeholder:text-[21px] text-[21px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((s) => !s)}
                      className="absolute right-[15px] top-1/2 -translate-y-1/2 text-[#19191980] hover:text-[#191919] focus:outline-none"
                      aria-label={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                      title={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showConfirmPassword ? (
                        <div className="w-[41px] h-[18px]">
                          <EyeClosed className=" text-[#191919] w-full " />
                        </div>
                      ) : (
                        <div className="w-[41px] h-[18px]">
                          <Eye className=" text-[#191919] w-full " />
                        </div>
                      )}
                    </button>
                  </div>

                  {/* Terms & Policy checkbox */}
                  <div className="mt-[20px] flex items-center">
                    <div className="relative">
                      <input
                        type="checkbox"
                        id="terms"
                        className="w-[23px] h-[23px] border-2 border-[#191919] bg-white appearance-none outline-none focus:ring-0 rounded-none peer"
                      />
                      {/* Custom tick SVG, only visible when checked */}
                      <svg
                        className="absolute left-0 top-0 w-[23px] h-[23px] pointer-events-none hidden peer-checked:block"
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
                      className="ml-[31px] font-inter-tight font-normal text-[21px] leading-[100%] tracking-[-0.03em] underline text-[#19191980]"
                    >
                      I agree to the Terms & Policy
                    </label>
                  </div>
                </>
              )}
              {/* Name field removed */}
              <div className="mt-[50px] flex items-center">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-[132px] h-[55px] rounded-[30px] font-normal font-inter-tight text-[21px]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      {isLogin ? 'Loging in...' : 'Signing Up...'}
                    </>
                  ) : (
                    <>{isLogin ? <>Login</> : <>Signup</>}</>
                  )}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#F8AF43] w-[55px] h-[55px] rounded-[30px] font-normal font-inter-tight text-[21px] flex items-center justify-center"
                >
                  <ArrowUpRight />
                </button>
              </div>
            </form>

            <div className="mt-[60px] text-[21px] font-normal font-inter-tight text-start text-[#191919]">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                  setFormData({
                    email: '',
                    password: '',
                    confirmPassword: '',
                    gender: '',
                    age: '',
                  });
                  setShowPassword(false);
                  setShowConfirmPassword(false);
                }}
                className=""
              >
                {isLogin
                  ? "Don't have an account? "
                  : 'Already have an account? '}
                <span className="text-[#F8AF43] underline">
                  {isLogin ? 'Signup' : 'Log it'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="">
        <img className="w-full h-full" src="/auth.png" alt="" />
      </div>
    </div>
  );
}
