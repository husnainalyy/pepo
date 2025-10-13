import Image from 'next/image';
import topGradient from '@/assets/pink-gradient.png';
import bottomGradient from '@/assets/blue-bottom-gradient.png';
import rightImages from '@/assets/right-galaxy.png';
import leftImages from '@/assets/left-galaxy.png';
import footer from '@/assets/footer.png';

const GalaxySection = () => {
  return (
    <>
      <section className="w-full min-h-screen relative font-inter-tight py-12 sm:py-16 md:py-20 lg:py-24 overflow-visible">
        <Image
          src={topGradient}
          alt="pink gradient"
          className="absolute top-0 right-0 pointer-events-none w-full sm:w-auto"
        />
        <Image
          src={bottomGradient}
          alt="blue gradient"
          className="absolute bottom-[-100px] sm:bottom-[-150px] lg:bottom-[-200px] left-0 pointer-events-none z-40 w-full sm:w-auto"
        />

        <div className="hidden md:block">
          <Image
            src={leftImages}
            alt="left galaxy"
            className="absolute top-8 sm:top-12 lg:top-16 left-0 w-[40%] sm:w-[35%] lg:w-1/3 max-w-[420px] z-50 pointer-events-none"
          />
          <button className="absolute left-[5%] sm:left-[6%] lg:left-[8%] top-[25%] sm:top-[28%] lg:top-[32%] z-50 py-2 sm:py-3 lg:py-[15px] px-4 sm:px-5 lg:px-[30px] w-auto sm:w-[180px] lg:w-[224px] h-[48px] sm:h-[52px] lg:h-[56px] backdrop-blur-xl rounded-[30px] bg-[#FCD99B]/50 text-[#191919CC] shadow-lg text-sm sm:text-base lg:text-[16px] whitespace-nowrap">
            Halloween costumes
          </button>
        </div>

        <div className="hidden md:block">
          <Image
            src={rightImages}
            alt="right galaxy"
            className="absolute bottom-4 sm:bottom-6 lg:bottom-8 right-4 sm:right-6 lg:right-8 w-[40%] sm:w-[35%] lg:w-1/3 max-w-[420px] z-10 pointer-events-none"
          />
          <button className="absolute right-[4%] sm:right-[5%] lg:right-[6%] top-[55%] sm:top-[58%] lg:top-[60%] z-20 py-2 sm:py-3 lg:py-[15px] px-4 sm:px-5 lg:px-[30px] w-auto sm:w-[180px] lg:w-[224px] h-[48px] sm:h-[52px] lg:h-[56px] rounded-[30px] backdrop-blur-xl bg-[#FB9E9C]/50 text-[#191919CC] shadow-lg text-sm sm:text-base lg:text-[16px] whitespace-nowrap">
            Fall outfit ideas
          </button>
        </div>

        <div className="w-full flex items-center justify-center absolute top-1/2 -translate-y-1/2 z-30 px-4 sm:px-6">
          <div className="text-center max-w-[1000px]">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-[70px] xl:text-[90px] leading-[0.9] text-[#000] px-4">
              Create a galaxy for
            </h2>
            <div className="mt-2">
              <span className="block text-[#19191980] font-nyght-serif-italic italic text-xl sm:text-2xl md:text-3xl lg:text-[44px] xl:text-[64px] opacity-80 transform translate-y-1">
                (any occasion)
              </span>
            </div>
          </div>
        </div>
      </section>

      <footer className="z-10 flex flex-col lg:flex-row pr-0 lg:pr-[50px] items-start lg:items-center gap-8 sm:gap-10 lg:gap-[50px] relative justify-between font-inter-tight bg-transparent px-4 sm:px-6 lg:px-0">
        <div className="w-full lg:w-auto order-2 lg:order-1">
          <Image
            src={footer}
            alt=""
            className="relative lg:absolute lg:bottom-0 w-full lg:max-w-[60%]"
          />
        </div>

        <div className="flex flex-col text-xs sm:text-sm lg:text-[14px] justify-between items-start gap-12 sm:gap-16 lg:gap-[119px] mt-8 sm:mt-12 lg:mt-[96px] w-full lg:w-auto order-1 lg:order-2">
          <div className="text-[#191919]">
            Socials
            <div className="mt-3 sm:mt-4 lg:mt-[15px] text-[#19191980] space-y-1">
              <p>Instagram</p>
              <p>Threads</p>
              <p>X</p>
              <p>LinkedIn</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row bg-none items-start sm:items-center text-[#19191980] justify-start sm:justify-between gap-4 sm:gap-8 lg:gap-[58px] mb-8 sm:mb-10 lg:mb-[50px]">
            <p className="whitespace-nowrap">Terms & Conditions Policy</p>
            <p className="whitespace-nowrap">Cookies Policy</p>
            <p className="whitespace-nowrap">Privacy Policy</p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default GalaxySection;
