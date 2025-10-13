'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import FloatingCard from './FloatingCard';
import Image from 'next/image';
import yellow from '@/assets/yellow-gradient.png';
import blue from '@/assets/blue-gradient.png';
// product images kept in assets folder
import prod1 from '@/assets/1.png';
import prod2 from '@/assets/2.png';
import prod3 from '@/assets/3.png';
import prod4 from '@/assets/4.png';
import prod5 from '@/assets/5.png';
import prod6 from '@/assets/6.png';
import prod7 from '@/assets/7.png';
import product from '@/assets/product.png';
import { useMemo } from 'react';

const Hero = () => {
  // Create arrays of all product images
  const productImages = [
    prod1,
    prod2,
    prod3,
    prod4,
    prod5,
    prod6,
    prod7,
    product,
  ];
  const [query, setQuery] = useState('');
  const router = useRouter();

  // Shuffle function
  const shuffleArray = (array: any[]) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // Define card configurations for left side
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

  // Define card configurations for right side
  const rightCards = [
    {
      height: '135px',
      width: '83px',
      delay: 0.1,
      position: { top: '4%', right: '15%' },
    },
    {
      height: '229px',
      width: '141px',
      delay: 0.3,
      position: { top: '20%', right: '8%' },
    },
    {
      height: '97px',
      width: '60px',
      delay: 0.5,
      position: { top: '45%', right: '3%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 0.7,
      position: { top: '50%', right: '12%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 0.9,
      position: { top: '60%', right: '1%' },
    },
    {
      height: '130px',
      width: '80px',
      delay: 1.1,
      position: { top: '75%', right: '15%' },
    },
    {
      height: '185px',
      width: '114px',
      delay: 1.3,
      position: { top: '80%', right: '3%' },
    },
  ];

  // Shuffle and assign random images to cards (memoized to prevent re-shuffling on re-renders)
  const { leftImages, rightImages } = useMemo(() => {
    const allShuffled = shuffleArray([...productImages, ...productImages]);
    return {
      leftImages: allShuffled.slice(0, leftCards.length),
      rightImages: allShuffled.slice(
        leftCards.length,
        leftCards.length + rightCards.length
      ),
    };
  }, []);

  return (
    <section className="relative font-inter-tight font-normal min-h-screen pt-24 lg:pt-32 pb-16 overflow-hidden">
      {/* Gradient backgrounds */}
      <Image src={blue} alt="blue" className="top-0 right-0 absolute" />
      <Image src={yellow} alt="yellow" className="bottom-0 left-0 absolute" />

      {/* Floating product cards - left side */}
      <div className="hidden md:block">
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

      {/* Floating product cards - right side */}
      <div className="hidden md:block">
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
                className="w-full bg-transparent border-none outline-none text-base lg:text-lg placeholder:text-[#19191980] text-center placeholder:text-center font-normal text-[#19191980]"
              />

              <div className="flex justify-center gap-2 mt-8 items-center flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#19191999] bg-transparent hover:bg-white/10 text-[##19191999] font-normal h-auto py-2 px-4 text-sm"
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
                  onClick={() => {
                    if (query.trim()) {
                      router.push(
                        `/product-search?q=${encodeURIComponent(query.trim())}`
                      );
                    }
                  }}
                >
                  Search more
                </Button>
              </div>
            </div>
          </div>

          {/* Suggestions */}
          <div className="w-full flex flex-col items-center gap-[15px] justify-center">
            <button className="text-left text-[#19191999] transition-colors text-sm font-light">
              Fall Outfit ideas 2025
            </button>
            <button className="text-left text-[#19191999] transition-colors text-sm font-light">
              Halloween costumes
            </button>
            <button className="text-left text-[#19191999] backdrop-blur-[2px] transition-colors text-sm font-light">
              Halloween costumes
            </button>
            <button className="text-left text-[#19191999] transition-colors backdrop-blur-[8px] text-sm font-light">
              Halloween costumes
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
