import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

const Header = () => {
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
              className="w-[82px] h-[26px] sm:w-[92px] sm:h-[29px] lg:w-[102px] lg:h-[32px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/signup"
              className="bg-[#F8AF43] px-4 sm:px-5 md:px-6 lg:px-8 h-[45px] sm:h-[50px] lg:h-[55px] rounded-[30px] font-normal font-inter-tight text-base sm:text-lg lg:text-[21px] flex items-center justify-center hover:bg-[#f7a730] transition-colors"
            >
              Sign up
            </Link>

            <button
              type="button"
              className="bg-[#F8AF43] w-[45px] h-[45px] sm:w-[50px] sm:h-[50px] lg:w-[55px] lg:h-[55px] rounded-[30px] font-normal font-inter-tight flex items-center justify-center hover:bg-[#f7a730] transition-colors"
              aria-label="Open"
            >
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
