import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import photos from '@/assets/photos.png';

const ShopSmarter = () => {
  return (
    <section className="px-4 sm:px-6 md:px-12 lg:px-26 pt-16 sm:pt-20 md:pt-24 lg:pt-28 font-inter-tight">
      <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
        <div className="flex-1 text-center lg:text-left w-full">
          <h2 className="text-2xl sm:text-3xl md:text-4xl xl:text-5xl font-normal leading-tight">
            Shop{' '}
            <span className="font-nyght-serif-italic font-normal">smarter</span>
            , not harder
          </h2>
          <p className="text-[#19191980] text-base sm:text-lg md:text-xl lg:text-[21px] font-normal mb-8 sm:mb-10 lg:mb-[50px] mt-2">
            No more scattered browsing —
            <span className="text-[#191919]">just results that matter.</span>
          </p>
          <div className="flex items-center justify-center lg:justify-start gap-3 sm:gap-4">
            <button className="bg-[#F8AF43CC] text-nowrap text-center w-full sm:w-auto px-6 sm:px-8 lg:w-[244px] h-[50px] sm:h-[55px] rounded-[30px] font-normal font-inter-tight text-base sm:text-lg lg:text-[18px] hover:bg-[#f7a730] transition-colors">
              Create your own galaxy
            </button>
            <button
              type="button"
              className="bg-[#F8AF43CC] w-[50px] h-[50px] sm:w-[55px] sm:h-[55px] rounded-[30px] font-normal font-inter-tight flex items-center justify-center hover:bg-[#f7a730] transition-colors flex-shrink-0"
              aria-label="open"
            >
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        <div className="flex items-center flex-col gap-3 w-full lg:w-auto">
          <div className="flex -space-y-2 flex-col">
            <Image
              src={photos}
              alt="photos"
              className="w-full max-w-[300px] sm:max-w-[350px] lg:max-w-none"
            />
          </div>
          <div className="ml-2 text-center lg:text-left">
            <div className="w-full flex items-center lg:items-start justify-center lg:justify-start flex-col">
              <p className="text-2xl sm:text-3xl lg:text-[31px] font-normal font-nyght-serif-italic">
                10k+
              </p>
              <p className="text-base sm:text-lg lg:text-[21px] text-[#19191980] font-normal">
                Satisfied users
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShopSmarter;
