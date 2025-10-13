import Image from 'next/image';
import topGradient from '@/assets/pink-gradient.png';
import bottomGradient from '@/assets/blue-bottom-gradient.png';
import rightImages from '@/assets/right-galaxy.png';
import leftImages from '@/assets/left-galaxy.png';
import footer from '@/assets/footer.png';

const GalaxySection = () => {
  return (
    <>
      <section className="w-full h-screen relative font-inter-tight py-24 overflow-visible">
        {/* background gradients */}
        <Image
          src={topGradient}
          alt="pink gradient"
          className="absolute top-0 right-0 pointer-events-none"
        />
        <Image
          src={bottomGradient}
          alt="blue gradient"
          className="absolute bottom-[-200px] left-0 pointer-events-none z-40"
        />

        {/* left cluster + button */}
        <Image
          src={leftImages}
          alt="left galaxy"
          className="absolute top-16 w-1/3 max-w-[420px] z-50 pointer-events-none"
        />
        <button className="absolute left-[8%] top-[32%] z-50 py-[15px] px-[30px] w-[224px] h-[56px] backdrop-blur-xl rounded-[30px] bg-[#FCD99B]/50 text-[#191919CC] shadow-lg">
          Halloween costumes
        </button>

        {/* right cluster + button */}
        <Image
          src={rightImages}
          alt="right galaxy"
          className="absolute bottom-8 right-8 w-1/3 max-w-[420px] z-10 pointer-events-none"
        />
        <button className="absolute right-[6%] top-[60%] z-20 py-[15px] px-[30px] w-[224px] h-[56px] rounded-[30px] backdrop-blur-xl bg-[#FB9E9C]/50 text-[#191919CC] shadow-lg">
          Fall outfit ideas
        </button>

        {/* center headline */}
        <div className="w-full flex items-center justify-center top-1/2 z-30 relative">
          <div className="text-center max-w-[1000px] px-6">
            <h2 className=" text-[64px] md:text-[70px] lg:text-[90px] leading-[0.9] text-nowrap text-[#000]">
              Create a galaxy for
            </h2>
            <div className="mt-2">
              <span className="block text-[#19191980] font-nyght-serif-italic italic text-[28px] md:text-[44px] lg:text-[64px] opacity-80 transform translate-y-1">
                (any occasion)
              </span>
            </div>
          </div>
        </div>
      </section>
      <footer className="z-10 flex pr-[50px] items-center gap-[50px] relative justify-between font-inter-tight text-nowrap bg-">
        <div>
          <Image
            src={footer}
            alt=""
            className="bottom-0 absolute max-w-[60%]"
          />
        </div>
        <div className="flex flex-col  text-[14px] justify-between items-start gap-[119px] mt-[96px]">
          <div className="text-[#191919]">
            Socials
            <div className="mt-[15px] text-[#19191980]">
              <p>Instagram</p>
              <p>Threads</p>
              <p>X</p>
              <p>LinkedIn</p>
            </div>
          </div>
          <div className="flex bg-none items-center text-[#19191980] justify-between gap-[58px] mb-[50px]">
            <p>Terms & Conditions Policy</p>
            <p>Cookies Policy</p>
            <p>Privacy Policy</p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default GalaxySection;
