'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import FloatingCard from './FloatingCard';
import Image from 'next/image';
import yellow from '@/assets/yellow-gradient.png';
import blue from '@/assets/blue-gradient.png';
import prod1 from '@/assets/1.png';
import prod2 from '@/assets/2.png';
import prod3 from '@/assets/3.png';
import prod4 from '@/assets/4.png';
import prod5 from '@/assets/5.png';
import prod6 from '@/assets/6.png';
import right1 from '@/assets/right1.png';
import right2 from '@/assets/right2.png';
import right3 from '@/assets/right3.png';
import right4 from '@/assets/right4.png';
import right5 from '@/assets/right5.png';
import right6 from '@/assets/right6.png';
import prod7 from '@/assets/7.png';
import product from '@/assets/product.png';
import { ImagePlus, ToggleLeftIcon } from 'lucide-react';
import cardsMobile from '@/assets/cards-mobile.png';

const Hero = () => {
  const left = [prod1, product, prod2, prod3, prod4, prod5, prod6, prod7];

  const right = [right1, right2, right3, right4, right5, right6];
  const [query, setQuery] = useState('');
  const router = useRouter();

  const leftCards = [
    {
      height: '177px',
      width: '109px',
      delay: 0,
      position: { top: '-5%', left: '17%' },
    },
    {
      height: '109px',
      width: '67px',
      delay: 0.2,
      position: { top: '13%', left: '7%' },
    },
    {
      height: '229px',
      width: '141px',
      delay: 0.4,
      position: { top: '25%', left: '13%' },
    },
    {
      height: '179px',
      width: '110px',
      delay: 0.6,
      position: { top: '43%', left: '1%' },
    },
    {
      height: '193px',
      width: '122px',
      delay: 0.8,
      position: { top: '55%', left: '12%' },
    },
    {
      height: '100px',
      width: '61px',
      delay: 1,
      position: { top: '73%', left: '8%' },
    },
    {
      height: '154px',
      width: '95px',
      delay: 1.2,
      position: { top: '80%', left: '1%' },
    },
    {
      height: '188px',
      width: '116px',
      delay: 1.4,
      position: { top: '80%', left: '16%' },
    },
  ];

  const rightCards = [
    {
      height: '135px',
      width: '83px',
      delay: 0.1,
      position: { top: '0%', right: '15%' },
    },
    {
      height: '229px',
      width: '141px',
      delay: 0.3,
      position: { top: '20%', right: '3%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 0.7,
      position: { top: '38%', right: '15%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 0.9,
      position: { top: '55%', right: '1%' },
    },
    {
      height: '130px',
      width: '80px',
      delay: 1.1,
      position: { top: '72%', right: '15%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 1.3,
      position: { top: '80%', right: '3%' },
    },
  ];

  // Use constant image assignment instead of shuffling
  const leftImages = left.slice(0, leftCards.length);
  // If we need more images than available, we'll use the initial ones again
  const rightImages = right.slice(0, rightCards.length);

  return (
    <section className="relative font-inter-tight font-normal min-h-screen pt-20 sm:pt-24 md:pt-28 lg:pt-32 pb-12 sm:pb-16 overflow-hidden flex items-center lg:items-start">
      <motion.div
        className="absolute inset-0 z-10 lg:hidden"
        initial={{ scale: 0.98 }}
        // animate={{
        //   x: [0, 15, -15, 20, -10, 5, -5, 0],
        //   y: [0, -10, 15, -5, 20, -15, 5, 0],
        // }}
        // transition={{
        //   duration: 20,
        //   repeat: Infinity,
        //   repeatType: 'loop',
        //   ease: 'linear',
        //   times: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1],
        // }}
      >
        <Image
          src={cardsMobile}
          alt="mobile background"
          className="object-cover w-full h-full"
          priority
          fill
        />
      </motion.div>
      <Image
        src={blue}
        alt="blue"
        className="top-0 -right-18 z-0 lg:right-0 absolute w-full sm:w-auto"
      />
      <Image
        src={yellow}
        alt="yellow"
        className="-bottom-26 -left-10 z-0 lg:left-0 lg:bottom-0 absolute w-full sm:w-auto"
      />

      <div className="hidden lg:block">
        {leftCards.map((card, index) => (
          <FloatingCard
            key={`left-${index}`}
            image={leftImages[index]}
            delay={card.delay}
            height={card.height}
            width={card.width}
            position={card.position}
          />
        ))}
      </div>

      <div className="hidden lg:block">
        {rightCards.map((card, index) => (
          <FloatingCard
            key={`right-${index}`}
            image={rightImages[index]}
            delay={card.delay}
            height={card.height}
            width={card.width}
            position={card.position}
          />
        ))}
      </div>

      <div className="container mx-auto px-4 sm:px-6 relative z-10 flex-1 flex items-center justify-center">
        <div className="max-w-4xl mx-auto text-center space-y-4 sm:space-y-6 lg:space-y-8 relative">
          <h1 className="text-3xl sm:text-4xl md:text-7xl text-[#191919] lg:text-[#191919] tracking-tight leading-tight lg:mt-20">
            Enter the{' '}
            <span className="font-nyght-serif-italic text-[#19191980] font-normal">
              &#40;first ever&#41;
            </span>
            <br />
            AI shopping mall
          </h1>

          <p className="text-[#191919] font-normal text-base sm:text-lg md:text-xl lg:text-lg px-4">
            Search anything. Find everything. Save it in your own universe.
          </p>

          <div className="max-w-2xl mx-auto bg-[#DEDDD9] text-[#19191980] rounded-[30px] p-4 sm:p-6 lg:p-8 shadow-xl">
            <div className="flex flex-col gap-4 sm:gap-5">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    router.push(
                      `/product-search?q=${encodeURIComponent(query.trim())}`
                    );
                  }
                }}
                placeholder="Type to see anything"
                className="w-full bg-transparent border-none outline-none text-sm sm:text-base lg:text-lg placeholder:text-[#19191980] text-center placeholder:text-center font-normal text-[#19191980]"
              />

              <div className="flex justify-center gap-2 mt-4 sm:mt-6 lg:mt-8 items-center flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10 text-[#19191999] font-normal h-auto py-1.5 sm:py-2 px-3 sm:px-5 text-xs sm:text-sm"
                >
                  <ImagePlus />
                  Add Image
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10 text-[#19191999] font-normal h-auto py-1.5 sm:py-2 px-3 sm:px-4 text-xs sm:text-sm"
                  onClick={() => {
                    if (query.trim()) {
                      router.push(
                        `/product-search?q=${encodeURIComponent(query.trim())}`
                      );
                    }
                  }}
                >
                  <ToggleLeftIcon />
                  Give Deeper
                </Button>
              </div>
            </div>
          </div>

          <div className="w-full hidden md:flex flex-col items-center gap-3 sm:gap-[15px] justify-center pt-4">
            <button
              className="text-left text-[#19191999] transition-colors text-xs sm:text-sm font-light"
              onClick={() => {
                setQuery('Fall Outfit ideas 2025');
              }}
            >
              Fall Outfit ideas 2025
            </button>
            <button
              className="text-left text-[#19191999] transition-colors text-xs sm:text-sm font-light"
              onClick={() => {
                setQuery('Halloween costumes');
              }}
            >
              Halloween costumes
            </button>
            <button
              className="text-left text-[#19191999] backdrop-blur-[2px] transition-colors text-xs sm:text-sm font-light"
              onClick={() => {
                setQuery('Fall Jacket');
              }}
            >
              Fall Jacket
            </button>
            <button
              className="text-left text-[#19191999] transition-colors backdrop-blur-[8px] text-xs sm:text-sm font-light"
              onClick={() => {
                setQuery('Winter Outfits');
              }}
            >
              Winter Outfits
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
