import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import photos from '@/assets/photos.png';
const ShopSmarter = () => {
  return (
    <section className="px-26 font-inter-tight">
      <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
        <div className="flex-1 text-center lg:text-left">
          <h2 className="text-3xl lg:text-4xl xl:text-5xl font-normal leading-tight">
            Shop{' '}
            <span className="font-nyght-serif-italic font-normal">smarter</span>
            , not harder
          </h2>
          <p className="text-[#19191980] lg:text-lg text-[21px] font-normal mb-[50px]">
            No more scattered browsing –
            <span className="text-[#191919]">just results that matter.</span>
          </p>
          <div className="flex items-center gap-4">
            <button className="bg-[#F8AF43] w-[244px] h-[55px] rounded-[30px] font-normal font-inter-tight text-[21px]">
              Create your own galaxy
            </button>
            <button
              type="button"
              className="bg-[#F8AF43] w-[55px] h-[55px] rounded-[30px] font-normal font-inter-tight flex items-center justify-center"
              aria-label="open"
            >
              <ArrowUpRight />
            </button>
          </div>
        </div>

        <div className="flex items-center flex-col gap-3">
          <div className="flex -space-y-2 flex-col">
            <Image src={photos} alt="photos" />
          </div>
          <div className="ml-2">
            <div className="w-full flex items-start justify-start flex-col">
              <p className="text-[31px] font-normal text-start font-nyght-serif-italic">
                10k+
              </p>
              <p className="text-[21px] text-[#19191980] font-normal text-start">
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
