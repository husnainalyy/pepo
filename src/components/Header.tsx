import { Button } from '@/components/ui/button';
import { ArrowUpRight } from 'lucide-react';

const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="p-[50px]">
        <div className="flex items-center justify-between">
          <div className="text-xl w-[102.23828125px] lg:text-2xl font-normal tracking-tight">
            <img src="/Pepo.png" alt="" />
          </div>
          <div className="flex items-center">
            <button
              type="submit"
              className="bg-[#F8AF43] w-[108px] h-[55px] rounded-[30px] font-normal font-inter-tight text-[21px]"
            >
              Sign up
            </button>
            <button
              type="submit"
              className="bg-[#F8AF43] w-[55px] h-[55px] rounded-[30px] font-normal font-inter-tight text-[21px] flex items-center justify-center"
            >
              <ArrowUpRight />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
