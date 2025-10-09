import Image from 'next/image';
import topGradient from '@/assets/pink-gradient.png';
import bottomGradient from '@/assets/blue-bottom-gradient.png';
import rightImages from '@/assets/right-galaxy.png';
import leftImages from '@/assets/left-galaxy.png';

const GalaxySection = () => {
  return (
    <section className="w-full h-screen relative font-inter-tight py-24 overflow-hidden">
      {/* background gradients */}
      <Image
        src={topGradient}
        alt="pink gradient"
        className="absolute top-0 right-0 pointer-events-none"
      />
      <Image
        src={bottomGradient}
        alt="blue gradient"
        className="absolute bottom-[-200px] left-0 pointer-events-none"
      />

      {/* left cluster + button */}
      <Image
        src={leftImages}
        alt="left galaxy"
        className="absolute top-16 left-8 w-1/3 max-w-[420px] z-10 pointer-events-none"
      />
      <button className="absolute left-[8%] top-[32%] z-20 py-[15px] px-[30px] w-[224px] h-[56px] backdrop-blur-xl rounded-[30px] bg-[#FCD99B]/50 text-[#191919CC] shadow-lg">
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
  );
};

export default GalaxySection;
