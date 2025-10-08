import { Button } from '@/components/ui/button';
import { ImageIcon, Sparkles, ToggleLeft } from 'lucide-react';
import FloatingCard from './FloatingCard';
import productHoodie from '@/assets/product-blue-hoodie.jpg';
import productPants from '@/assets/product-pants.jpg';
import productJacket from '@/assets/product-jacket.jpg';
import productSweatshirt from '@/assets/product-sweatshirt.jpg';
import productSweater from '@/assets/product-sweater.jpg';
import productShoes from '@/assets/product-shoes.jpg';
import prod1 from '@/assets/1.png';
import prod2 from '@/assets/2.png';
import prod3 from '@/assets/3.png';
import prod4 from '@/assets/4.png';
import prod5 from '@/assets/5.png';
import prod6 from '@/assets/6.png';
import prod7 from '@/assets/7.png';
import product from '@/assets/product.png';
const Hero = () => {
  return (
    <section className="relative font-inter-tight font-normal min-h-screen pt-24 lg:pt-32 pb-16 overflow-hidden">
      {/* Gradient backgrounds */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="hero-gradient-left" />
        <div className="hero-gradient-right" />
      </div>
      {/* Floating product cards - left side */}
      <div className="hidden md:block">
        <FloatingCard
          image={prod1}
          delay={0}
          height="177px"
          width="109px"
          position={{ top: '-5%', left: '17%' }}
        />
        <FloatingCard
          image={product}
          delay={0.5}
          height="109px"
          width="67px"
          position={{ top: '13%', left: '7%' }}
        />
        <FloatingCard
          image={prod2}
          height="229px"
          width="141px"
          delay={1}
          position={{ top: '25%', left: '13%' }}
        />
        <FloatingCard
          height="179px"
          width="110px"
          image={prod3}
          delay={1.5}
          position={{ top: '43%', left: '1%' }}
        />
        <FloatingCard
          height="193px"
          width="122px"
          image={prod4}
          delay={1.5}
          position={{ top: '55%', left: '12%' }}
        />
        <FloatingCard
          height="100px"
          width="61px"
          image={prod5}
          delay={1.5}
          position={{ top: '73%', left: '8%' }}
        />
        <FloatingCard
          height="154px"
          width="95px"
          image={prod6}
          delay={1.5}
          position={{ top: '80%', left: '1%' }}
        />
        <FloatingCard
          height="188px"
          width="116px"
          image={prod7}
          delay={1.5}
          position={{ top: '80%', left: '16%' }}
        />
      </div>

      {/* Floating product cards - right side */}
      <div className="hidden md:block">
        {/* Use right-based positioning (percentages) so cards stay visible on narrower screens */}
        <FloatingCard
          height="135px"
          width="83px"
          image={product}
          delay={0.3}
          position={{ top: '4%', right: '15%' }}
        />
        <FloatingCard
          height="229px"
          width="141px"
          image={product}
          delay={0.3}
          position={{ top: '20%', right: '8%' }}
        />
        <FloatingCard
          height="97px"
          width="60px"
          image={product}
          delay={0.8}
          position={{ top: '45%', right: '3%' }}
        />
        <FloatingCard
          height="185px"
          width="114px"
          image={product}
          delay={1.3}
          position={{ top: '50%', right: '12%' }}
        />
        <FloatingCard
          height="185px"
          width="114px"
          image={product}
          delay={1.8}
          position={{ top: '60%', right: '1%' }}
        />
        <FloatingCard
          height="130px"
          width="80px"
          image={product}
          delay={1.8}
          position={{ top: '75%', right: '15%' }}
        />
        <FloatingCard
          height="185px"
          width="114px"
          image={product}
          delay={1.8}
          position={{ top: '80%', right: '3%' }}
        />
      </div>

      {/* Main content */}
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-6 lg:space-y-8">
          {/* Hero title */}
          <h1 className="text-4xl text-[#191919] lg:text-6xl xl:text-7xl tracking-tight leading-tight mt-16 lg:mt-20">
            Enter the{' '}
            <span className="font-nyght-serif-italic text-[#19191980] font-normal">
              &#40;first ever&#41;
            </span>
            <br />
            AI shopping mall
          </h1>

          <p className="text-[#191919] font-normal text-[21px]">
            Search anything. Find everything. Save it in your own universe.
          </p>

          {/* Search bar */}
          <div className="max-w-2xl mx-auto bg-[#DEDDD9] text-[#19191980] rounded-[30px] p-6 lg:p-8 shadow-xl">
            <div className="flex flex-col gap-5">
              <input
                type="text"
                placeholder="Type to start anything"
                className="w-full bg-transparent border-none outline-none text-base lg:text-lg placeholder:text-[#19191980] text-center placeholder:text-center font-normal text-[#19191980]"
              />

              <div className="flex justify-center gap-2 mt-8  items-center">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10  text-[##19191999] font-normal h-auto py-2 px-4 text-sm"
                >
                  Show premium brands only
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10 text-[##19191999] font-normal h-auto py-2 px-4 text-sm"
                >
                  Show discounted prices
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10 text-[##19191999] font-normal h-auto py-2 px-4 text-sm"
                >
                  Search more
                </Button>
              </div>
            </div>
          </div>
          {/* Suggestions */}
          <div className="w-full flex flex-col items-center gap-[15px] justify-center">
            <button className=" text-left text-[#19191999] transition-colors text-sm font-light">
              Fall Outfit ideas 2025
            </button>
            <button className=" text-left text-[#19191999] transition-colors text-sm font-light">
              Halloween costumes
            </button>
            <button className=" text-left text-[#19191999] backdrop-blur-[2px] transition-colors text-sm font-light">
              Halloween costumes
            </button>
            <button className=" text-left text-[#19191999] transition-colors backdrop-blur-[8px] text-sm font-light">
              Halloween costumes
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
