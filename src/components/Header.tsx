'use client';
import Image from 'next/image';
import { ArrowUpRight, User } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

const Header = () => {
  const { user, loading } = useAuth();
  return (
    <header className="fixed top-0 left-0 right-0 z-[1000]">
      <div className="p-4 sm:p-6 md:p-8 lg:p-[50px]">
        <div className="flex items-center justify-between">
          <div className="text-xl lg:text-2xl font-normal tracking-tight">
            <Image
              src="/Pepo.png"
              alt="Pepo"
              width={82}
              height={26}
              className="w-[82px] object-contain h-[26px] sm:w-[92px] sm:h-[29px] lg:w-[102px] lg:h-[32px]"
            />
          </div>
          <div className="flex items-center gap-2">
            {loading ? (
              // Show loading state - you can customize this
              <div className="w-[45px] h-[45px] rounded-[30px] bg-gray-200 animate-pulse"></div>
            ) : !user ? (
              <>
                <Link
                  href="/signup"
                  className="bg-[#F8AF43] px-4 sm:px-5 md:px-6 lg:px-8 h-[45px] rounded-[30px] font-normal font-inter-tight text-base sm:text-lg lg:text-[21px] flex items-center justify-center hover:bg-[#f7a730] transition-colors"
                >
                  Sign up
                </Link>

                <Link
                  href="/signup"
                  className="bg-[#F8AF43] w-[45px] h-[45px] rounded-[30px] font-normal font-inter-tight flex items-center justify-center hover:bg-[#f7a730] transition-colors"
                  aria-label="Open"
                >
                  <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </Link>
              </>
            ) : (
              <Link
                href="/product-search"
                className="bg-[#F8AF43] w-[45px] h-[45px] rounded-[30px] font-normal font-inter-tight flex items-center justify-center hover:bg-[#f7a730] transition-colors"
                aria-label="Open"
              >
                <User className="w-5 h-5 sm:w-6 sm:h-6" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
